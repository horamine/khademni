package com.example.userservice.selection;

import com.example.userservice.selection.entity.Criterion;
import com.example.userservice.selection.entity.ProofType;
import com.example.userservice.selection.entity.Trade;
import com.example.userservice.selection.entity.Promotion;
import com.example.userservice.selection.repository.CriterionRepository;
import com.example.userservice.selection.repository.PromotionRepository;
import com.example.userservice.selection.repository.TradeRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;

import static com.example.userservice.selection.entity.ProofType.FILE;
import static com.example.userservice.selection.entity.ProofType.LINK;
import static com.example.userservice.selection.entity.ProofType.TEXT;
import static com.example.userservice.selection.entity.ProofType.VIDEO;

/** Starting data of the selection (métiers and their standard), written once on an empty database. */
@Slf4j
@Component
@Order(10)
@RequiredArgsConstructor
public class SelectionSeeder implements ApplicationRunner {

    private final TradeRepository tradeRepository;
    private final CriterionRepository criterionRepository;
    private final PromotionRepository promotionRepository;
    private final Clock clock;

    /** Opens a first promotion (Djerba) on an empty database; off in the tests. */
    @Value("${selection.seed-promotion:true}")
    private boolean seedPromotion;

    private Trade current;
    private int position;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (tradeRepository.count() == 0) {
            seedTrades();
        }
        if (seedPromotion && promotionRepository.count() == 0) {
            seedPromotion();
        }
    }

    private void seedTrades() {
        trade("FRONTEND_DEV", "Développeur front-end", "مطوّر واجهات أمامية");
        criterion("Un site ou une application en ligne", "موقع أو تطبيق منشور على الإنترنت",
                "Le lien d'une interface que tu as réalisée, accessible publiquement.",
                "رابط واجهة أنجزتها بنفسك ومتاحة للعموم.", LINK);
        criterion("Du code lisible et versionné", "شيفرة مقروءة ومُدارة بنظام إصدارات",
                "Le lien d'un dépôt Git (GitHub, GitLab) avec un historique de commits clair.",
                "رابط مستودع Git ‏(GitHub أو GitLab) بسجلّ تعديلات واضح.", LINK);
        criterion("Une interface adaptée au mobile", "واجهة متلائمة مع الهاتف",
                "Une courte vidéo qui montre la même page sur ordinateur et sur téléphone.",
                "فيديو قصير يُظهر نفس الصفحة على الحاسوب وعلى الهاتف.", VIDEO);
        criterion("Accessibilité et performance", "سهولة الوصول والأداء",
                "Le rapport Lighthouse (PDF ou capture) d'une page que tu as construite.",
                "تقرير Lighthouse ‏(PDF أو صورة) لصفحة قمت ببنائها.", FILE);
        criterion("Expliquer un choix technique", "شرح اختيار تقني",
                "En quelques lignes : un problème rencontré, la solution retenue et pourquoi.",
                "في بضعة أسطر: مشكلة واجهتها، الحلّ الذي اخترته ولماذا.", TEXT);

        trade("UI_DESIGNER", "Designer UI", "مصمّم واجهات المستخدم");
        criterion("Une étude de cas complète", "دراسة حالة كاملة",
                "Le lien d'une étude de cas (Behance, Dribbble, Figma) : besoin, recherche, maquettes.",
                "رابط دراسة حالة ‏(Behance أو Dribbble أو Figma): الحاجة، البحث، النماذج.", LINK);
        criterion("Des maquettes cohérentes", "نماذج متناسقة",
                "Un PDF de 3 à 6 écrans d'un même produit, avec leurs couleurs et leur typographie.",
                "ملف PDF من 3 إلى 6 شاشات لنفس المنتج، مع ألوانها وخطوطها.", FILE);
        criterion("Un prototype interactif", "نموذج أولي تفاعلي",
                "Une vidéo de parcours dans un prototype cliquable.",
                "فيديو يعرض التنقّل داخل نموذج أولي قابل للنقر.", VIDEO);
        criterion("Penser à l'arabe et au sens droite-gauche", "مراعاة العربية والكتابة من اليمين إلى اليسار",
                "Un même écran conçu en français et en arabe, dans un seul fichier.",
                "نفس الشاشة مصمّمة بالفرنسية وبالعربية في ملف واحد.", FILE);
        criterion("Justifier ses choix", "تعليل الاختيارات",
                "En quelques lignes : à qui s'adresse l'écran et ce que tes choix changent pour lui.",
                "في بضعة أسطر: لمن موجّهة الشاشة وماذا تغيّر اختياراتك بالنسبة إليه.", TEXT);

        trade("WEB_WRITER", "Rédacteur web", "كاتب محتوى للويب");
        criterion("Des articles publiés", "مقالات منشورة",
                "Le lien d'un article publié sous ton nom, de plus de 800 mots.",
                "رابط مقال منشور باسمك يتجاوز 800 كلمة.", LINK);
        criterion("Écrire pour le référencement", "الكتابة لمحرّكات البحث",
                "Un texte optimisé pour un mot-clé, avec titre, intertitres et méta-description (PDF).",
                "نصّ محسّن لكلمة مفتاحية، بعنوان وعناوين فرعية ووصف ميتا ‏(PDF).", FILE);
        criterion("Écrire en arabe et en français", "الكتابة بالعربية والفرنسية",
                "Un même court texte écrit dans les deux langues, sans traduction mot à mot.",
                "نصّ قصير واحد مكتوب باللغتين، دون ترجمة حرفية.", TEXT);
        criterion("Adapter le ton à une marque", "ملاءمة الأسلوب مع العلامة",
                "Trois accroches pour un même produit, chacune pour un public différent.",
                "ثلاث جمل جذب لنفس المنتج، كلّ واحدة لجمهور مختلف.", TEXT);

        trade("VIDEO_EDITOR", "Monteur vidéo", "مونتير فيديو");
        criterion("Une bande démo", "شريط عرض لأعمالك",
                "Le lien d'une vidéo de 1 à 2 minutes qui montre tes meilleurs montages.",
                "رابط فيديو من دقيقة إلى دقيقتين يعرض أفضل أعمال المونتاج لديك.", VIDEO);
        criterion("Un format court pour les réseaux", "فيديو قصير لمواقع التواصل",
                "Le lien d'une vidéo verticale de moins de 60 secondes, sous-titrée.",
                "رابط فيديو عمودي أقلّ من 60 ثانية مع ترجمة مكتوبة.", VIDEO);
        criterion("Étalonnage et son", "معالجة الألوان والصوت",
                "Une vidéo avant / après qui montre ton travail sur l'image et le son.",
                "فيديو قبل / بعد يُظهر عملك على الصورة والصوت.", VIDEO);
        criterion("Respect d'un brief", "احترام طلب الحريف",
                "Le brief d'un client et la vidéo livrée, réunis dans un PDF avec le lien.",
                "طلب الحريف والفيديو المسلَّم، في ملف PDF واحد مع الرابط.", FILE);
        criterion("Organisation du projet", "تنظيم المشروع",
                "En quelques lignes : comment tu ranges tes rushs, nommes tes fichiers et livres les exports.",
                "في بضعة أسطر: كيف ترتّب اللقطات، وتسمّي ملفاتك، وتسلّم النسخ النهائية.", TEXT);

        trade("COMMUNITY_MANAGER", "Community manager", "مسيّر مجتمعات رقمية");
        criterion("Une page animée", "صفحة تديرها",
                "Le lien d'une page ou d'un compte que tu animes depuis au moins 3 mois.",
                "رابط صفحة أو حساب تديره منذ 3 أشهر على الأقلّ.", LINK);
        criterion("Un calendrier éditorial", "رزنامة نشر",
                "Un mois de publications planifiées (PDF ou tableur exporté).",
                "شهر من المنشورات المبرمجة ‏(PDF أو جدول مُصدَّر).", FILE);
        criterion("Des résultats mesurés", "نتائج مقيسة",
                "Un rapport de statistiques (portée, engagement) avec ton analyse.",
                "تقرير إحصائيات ‏(الوصول، التفاعل) مع تحليلك.", FILE);
        criterion("Répondre à un client mécontent", "الردّ على حريف غير راضٍ",
                "Ta réponse publique à un commentaire négatif, en darija ou en français.",
                "ردّك العلني على تعليق سلبي، بالدارجة أو بالفرنسية.", TEXT);

        log.info("Selection: 5 métiers and their standard created");
    }

    /** Djerba, open for 60 days from the first start, 10 places per métier. */
    private void seedPromotion() {
        LocalDate today = LocalDate.now(clock);
        Promotion promotion = new Promotion();
        promotion.setName("Djerba");
        promotion.setOpensOn(today);
        promotion.setClosesOn(today.plusDays(60));
        tradeRepository.findByActiveTrueOrderByIdAsc().forEach(t -> promotion.getPlaces().put(t.getId(), 10));
        promotionRepository.save(promotion);
        log.info("Selection: promotion Djerba open until {}", promotion.getClosesOn());
    }

    private void trade(String code, String nameFr, String nameAr) {
        Trade trade = new Trade();
        trade.setCode(code);
        trade.setNameFr(nameFr);
        trade.setNameAr(nameAr);
        current = tradeRepository.save(trade);
        position = 0;
    }

    private void criterion(String titleFr, String titleAr, String descriptionFr, String descriptionAr, ProofType type) {
        Criterion criterion = new Criterion();
        criterion.setTradeId(current.getId());
        criterion.setPosition(++position);
        criterion.setTitleFr(titleFr);
        criterion.setTitleAr(titleAr);
        criterion.setDescriptionFr(descriptionFr);
        criterion.setDescriptionAr(descriptionAr);
        criterion.setProofType(type);
        criterionRepository.save(criterion);
    }
}
