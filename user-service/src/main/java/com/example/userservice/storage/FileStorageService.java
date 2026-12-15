package com.example.userservice.storage;

import com.example.userservice.exception.ApiException;
import com.example.userservice.exception.ErrorCode;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageInputStream;
import javax.imageio.stream.ImageOutputStream;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.Iterator;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Stores the uploaded photos, realisation images and CVs on disk (a Docker volume).
 *
 * - The real type is read from the first bytes of the file, never from its name
 *   or from the Content-Type sent by the browser.
 * - Images are decoded and re-encoded as JPEG (resized, metadata dropped): what is
 *   served back is always a clean image produced here.
 * - Stored names are generated (UUID): the name sent by the browser is never used.
 */
@Slf4j
@Service
public class FileStorageService {

    public static final long MAX_IMAGE_BYTES = 2L * 1024 * 1024;
    public static final long MAX_CV_BYTES = 5L * 1024 * 1024;
    /** Refuse images that would take too much memory once decoded. */
    private static final int MAX_SOURCE_PIXELS = 40_000_000;
    private static final Pattern STORED_NAME = Pattern.compile("^[0-9a-f\\-]{36}\\.(jpg|pdf)$");

    public enum Kind {
        PHOTO("photos", 512),
        REALISATION("realisations", 1200),
        CV("cv", 0),
        /** Proofs of the admission dossiers: PDF, or image resized to 1600 px. */
        PROOF("proofs", 1600),
        /** Image or capture of an escale, resized to 1600 px. */
        ESCALE("escales", 1600);

        final String folder;
        final int maxSide;

        Kind(String folder, int maxSide) {
            this.folder = folder;
            this.maxSide = maxSide;
        }
    }

    enum Detected { JPEG, PNG, WEBP, PDF, UNKNOWN }

    private final Path root;

    public FileStorageService(@Value("${storage.dir:/data/uploads}") String dir) {
        this.root = Path.of(dir).toAbsolutePath().normalize();
    }

    @PostConstruct
    void init() throws IOException {
        // Registers the WebP reader (TwelveMonkeys) from the application class loader
        ImageIO.scanForPlugins();
        for (Kind kind : Kind.values()) {
            Files.createDirectories(root.resolve(kind.folder));
        }
    }

    /** Checks, resizes and stores an image (JPG, PNG or WebP, 2 MB max); returns the generated name. */
    public String storeImage(MultipartFile file, Kind kind) {
        byte[] bytes = read(file, MAX_IMAGE_BYTES, ErrorCode.IMAGE_TOO_LARGE);
        Detected type = detect(bytes);
        if (type != Detected.JPEG && type != Detected.PNG && type != Detected.WEBP) {
            throw new ApiException(ErrorCode.IMAGE_TYPE_INVALID);
        }
        BufferedImage source = decode(bytes);
        byte[] jpeg = toJpeg(resize(source, kind.maxSide));
        return write(kind, ".jpg", jpeg);
    }

    /** Checks and stores a CV (real PDF, 5 MB max); returns the generated name. */
    public String storeCv(MultipartFile file) {
        byte[] bytes = read(file, MAX_CV_BYTES, ErrorCode.CV_TOO_LARGE);
        if (detect(bytes) != Detected.PDF) {
            throw new ApiException(ErrorCode.CV_TYPE_INVALID);
        }
        return write(Kind.CV, ".pdf", bytes);
    }

    /** Checks and stores the proof of a criterion: a real PDF, or a JPG, PNG or WebP image (5 MB max). */
    public String storeProof(MultipartFile file) {
        byte[] bytes = read(file, MAX_CV_BYTES, ErrorCode.PROOF_FILE_TOO_LARGE);
        Detected type = detect(bytes);
        if (type == Detected.PDF) {
            return write(Kind.PROOF, ".pdf", bytes);
        }
        if (type != Detected.JPEG && type != Detected.PNG && type != Detected.WEBP) {
            throw new ApiException(ErrorCode.PROOF_FILE_TYPE_INVALID);
        }
        return write(Kind.PROOF, ".jpg", toJpeg(resize(decode(bytes), Kind.PROOF.maxSide)));
    }

    public byte[] load(Kind kind, String name) {
        Path path = resolve(kind, name);
        try {
            return Files.readAllBytes(path);
        } catch (IOException e) {
            throw new ApiException(ErrorCode.FILE_NOT_FOUND);
        }
    }

    /** Best effort: a file left behind is only wasted space. */
    public void delete(Kind kind, String name) {
        if (name == null) {
            return;
        }
        try {
            Files.deleteIfExists(resolve(kind, name));
        } catch (IOException | ApiException e) {
            log.warn("Could not delete {} file {}: {}", kind, name, e.toString());
        }
    }

    // ---- helpers ----

    private static byte[] read(MultipartFile file, long max, ErrorCode tooLarge) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(ErrorCode.FILE_REQUIRED);
        }
        if (file.getSize() > max) {
            throw new ApiException(tooLarge);
        }
        try {
            byte[] bytes = file.getBytes();
            if (bytes.length > max) {
                throw new ApiException(tooLarge);
            }
            return bytes;
        } catch (IOException e) {
            throw new ApiException(ErrorCode.FILE_REQUIRED);
        }
    }

    /** File signatures ("magic numbers"). */
    static Detected detect(byte[] b) {
        if (b.length >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) {
            return Detected.JPEG;
        }
        byte[] png = {(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n'};
        if (b.length >= 8 && Arrays.equals(Arrays.copyOf(b, 8), png)) {
            return Detected.PNG;
        }
        if (b.length >= 12 && ascii(b, 0, 4).equals("RIFF") && ascii(b, 8, 4).equals("WEBP")) {
            return Detected.WEBP;
        }
        if (b.length >= 5 && ascii(b, 0, 5).equals("%PDF-")) {
            return Detected.PDF;
        }
        return Detected.UNKNOWN;
    }

    private static String ascii(byte[] b, int from, int length) {
        return new String(b, from, length, StandardCharsets.ISO_8859_1);
    }

    private static BufferedImage decode(byte[] bytes) {
        try (ImageInputStream in = ImageIO.createImageInputStream(new ByteArrayInputStream(bytes))) {
            Iterator<ImageReader> readers = ImageIO.getImageReaders(in);
            if (!readers.hasNext()) {
                throw new ApiException(ErrorCode.IMAGE_UNREADABLE);
            }
            ImageReader reader = readers.next();
            try {
                reader.setInput(in, true, true);
                long pixels = (long) reader.getWidth(0) * reader.getHeight(0);
                if (pixels <= 0 || pixels > MAX_SOURCE_PIXELS) {
                    throw new ApiException(ErrorCode.IMAGE_UNREADABLE);
                }
                return reader.read(0);
            } finally {
                reader.dispose();
            }
        } catch (IOException | RuntimeException e) {
            if (e instanceof ApiException api) {
                throw api;
            }
            throw new ApiException(ErrorCode.IMAGE_UNREADABLE);
        }
    }

    /** Fits the image in a maxSide x maxSide box (never enlarges), on a white background. */
    static BufferedImage resize(BufferedImage source, int maxSide) {
        double scale = Math.min(1.0, (double) maxSide / Math.max(source.getWidth(), source.getHeight()));
        int width = Math.max(1, (int) Math.round(source.getWidth() * scale));
        int height = Math.max(1, (int) Math.round(source.getHeight() * scale));
        BufferedImage target = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = target.createGraphics();
        try {
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
            g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            g.setColor(Color.WHITE);
            g.fillRect(0, 0, width, height);
            g.drawImage(source, 0, 0, width, height, null);
        } finally {
            g.dispose();
        }
        return target;
    }

    private static byte[] toJpeg(BufferedImage image) {
        ImageWriter writer = ImageIO.getImageWritersByFormatName("jpeg").next();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try (ImageOutputStream ios = ImageIO.createImageOutputStream(out)) {
            writer.setOutput(ios);
            ImageWriteParam param = writer.getDefaultWriteParam();
            param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
            param.setCompressionQuality(0.85f);
            writer.write(null, new IIOImage(image, null, null), param);
        } catch (IOException e) {
            throw new ApiException(ErrorCode.IMAGE_UNREADABLE);
        } finally {
            writer.dispose();
        }
        return out.toByteArray();
    }

    private String write(Kind kind, String extension, byte[] bytes) {
        String name = UUID.randomUUID() + extension;
        try {
            Files.write(resolve(kind, name), bytes);
        } catch (IOException e) {
            log.error("Could not store {} file", kind, e);
            throw new ApiException(ErrorCode.SERVER_ERROR);
        }
        return name;
    }

    private Path resolve(Kind kind, String name) {
        if (name == null || !STORED_NAME.matcher(name).matches()) {
            throw new ApiException(ErrorCode.FILE_NOT_FOUND);
        }
        return root.resolve(kind.folder).resolve(name);
    }
}
