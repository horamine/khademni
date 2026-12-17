package com.example.userservice.social.une;

/** A banner of « À la une »; an Arabic text is null when the admin left it empty. */
public record BannerView(Long id, Banner.Tone tone, String kickerFr, String kickerAr, String titleFr,
                         String titleAr, String textFr, String textAr, String ctaFr, String ctaAr,
                         String link, int position, boolean active) {

    static BannerView of(Banner b) {
        return new BannerView(b.getId(), b.getTone(), b.getKickerFr(), b.getKickerAr(), b.getTitleFr(),
                b.getTitleAr(), b.getTextFr(), b.getTextAr(), b.getCtaFr(), b.getCtaAr(), b.getLink(),
                b.getPosition(), b.isActive());
    }
}
