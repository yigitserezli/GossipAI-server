export type SupportedLang = "en" | "tr" | "de" | "es";

export const LANGUAGE_LABELS: Record<SupportedLang, string> = {
  en: "EN",
  tr: "TR",
  de: "DE",
  es: "ES",
};

export type PrivacySection = {
  title: string;
  paragraph?: string;
  paragraphAfter?: string;
  items?: string[];
  hasContactLink?: boolean;
  contactEmail?: string;
};

export type PrivacyTranslation = {
  pageTitle: string;
  lastUpdated: string;
  backToHome: string;
  footerRights: string;
  footerPrivacy: string;
  footerTerms: string;
  footerCookies: string;
  footerRefund: string;
  sections: PrivacySection[];
};

const LAST_UPDATED = {
  en: "December 12, 2026",
  tr: "12 Aralık 2026",
  de: "12. Dezember 2026",
  es: "12 de diciembre de 2026",
};

export const PRIVACY_TRANSLATIONS: Record<SupportedLang, PrivacyTranslation> = {
  en: {
    pageTitle: "Privacy Policy",
    lastUpdated: `Last updated: ${LAST_UPDATED.en}`,
    backToHome: "Back to home",
    footerRights: "All rights reserved.",
    footerPrivacy: "Privacy Policy",
    footerTerms: "Terms of Service",
    footerCookies: "Cookie Policy",
    footerRefund: "Refund Policy",
    sections: [
      {
        title: "1. Introduction",
        paragraph:
          'GossipAI operates the GossipAI mobile app and website (the "Service"). This Privacy Policy explains how we collect, use, and safeguard your information.',
      },
      {
        title: "2. Information We Collect",
        items: [
          "Account data: your name and email address when you register.",
          "Conversation content: messages or text you submit so GossipAI can generate relationship advice.",
          "Preference data: language and basic app settings.",
          "Subscription status: plan and entitlement information processed with RevenueCat.",
          "Device and diagnostics data: device type, operating system version, app version, and related technical logs.",
        ],
      },
      {
        title: "3. How We Use Your Information",
        items: [
          "To provide personalized AI relationship advice and maintain your account.",
          "To process AI requests and return results inside the Service.",
          "To manage subscriptions, access levels, and transaction-related support.",
          "To improve product quality, reliability, safety, and diagnostics.",
          "Only with your separate, optional permission: to train and improve AI models (see section 5).",
          "To prevent abuse and comply with legal obligations.",
        ],
      },
      {
        title: "4. How We Handle AI Data",
        paragraph:
          "Before you use an AI feature, we ask for your permission to send data to OpenAI. To generate a response, we may send your message, added context or chat log, recent conversation messages, saved summaries or memory, selected request preferences, a technical GossipAI account identifier, and any image you choose to attach. We do not sell your personal data. OpenAI API data is not used to train OpenAI models by default; OpenAI may retain limited data for abuse monitoring and as required to provide the service. GossipAI itself uses your conversations to train or improve AI models only if you turn on the optional permission described in section 5.",
      },
      {
        title: "5. Optional Model Training",
        paragraph:
          "Model training is a separate, optional permission and is off by default. You can turn it on when you allow AI data processing, or later in Settings. If you turn it on, the messages you write in the GossipAI app and the AI replies you receive from that moment on may be reviewed by the GossipAI team and used to train and improve the AI models that GossipAI uses, which may include training done with our AI service provider. Chats you import from WhatsApp are never included. This processing is based solely on your consent. You do not need this permission to use GossipAI, and declining it does not limit any feature. You can turn it off at any time in Settings; from then on the GossipAI team no longer sees your conversations and no new data is used for training. Data that has already been used to train a model cannot be removed from that model.",
      },
      {
        title: "6. Data Retention",
        paragraph:
          "You can permanently delete your account and associated data immediately in the app from Settings → Account → Delete My Account. Limited encrypted operational backups are removed within 30 days after deletion.",
      },
      {
        title: "7. Data Security",
        paragraph:
          "We use standard security measures including TLS in transit, secure password hashing, and authenticated access controls.",
      },
      {
        title: "8. Third-Party Services",
        items: [
          "OpenAI, which processes the AI request data described above to generate responses under applicable contractual and security protections.",
          "RevenueCat for subscription management and receipt-related payment status handling.",
          "Apple App Store and Google Play for app distribution and platform billing.",
          "Cloud hosting and email delivery providers needed to operate the Service.",
        ],
      },
      {
        title: "9. Age Restriction",
        paragraph:
          "The Service is intended for adults aged 18 and older and is not directed to children.",
      },
      {
        title: "10. Your Rights",
        paragraph:
          "Depending on your jurisdiction, you may request access, correction, deletion, restriction, objection, and portability of your personal data.",
      },
      {
        title: "11. International Transfers",
        paragraph:
          "If you access the Service from outside our hosting region, your data may be transferred internationally with required safeguards.",
      },
      {
        title: "12. Changes to This Policy",
        paragraph:
          'We may update this policy periodically and reflect changes by updating the "Last updated" date.',
      },
      {
        title: "13. Contact Us",
        paragraph: "For privacy questions, contact",
        hasContactLink: true,
        paragraphAfter: ".",
      },
    ],
  },

  tr: {
    pageTitle: "Gizlilik Politikası",
    lastUpdated: `Son güncelleme: ${LAST_UPDATED.tr}`,
    backToHome: "Ana sayfaya dön",
    footerRights: "Tüm hakları saklıdır.",
    footerPrivacy: "Gizlilik Politikası",
    footerTerms: "Kullanım Koşulları",
    footerCookies: "Çerez Politikası",
    footerRefund: "İade Politikası",
    sections: [
      {
        title: "1. Giriş",
        paragraph:
          'GossipAI, GossipAI mobil uygulamasını ve web sitesini ("Hizmet") işletmektedir. Bu Gizlilik Politikası, bilgilerinizi nasıl topladığımızı, kullandığımızı ve koruduğumuzu açıklar.',
      },
      {
        title: "2. Topladığımız Bilgiler",
        items: [
          "Hesap verileri: ad, e-posta adresi ve şifre hash'i.",
          "Kullanıcı tarafından oluşturulan içerik: gönüllü olarak ilettiğiniz mesaj metinleri.",
          "Kullanım verileri: özellik etkileşimleri ve oturum meta verileri.",
          "Cihaz verileri: cihaz türü, işletim sistemi sürümü, uygulama sürümü.",
          "Log verileri: IP adresi, tarayıcı türü, çökme raporları.",
        ],
      },
      {
        title: "3. Bilgilerinizi Nasıl Kullanıyoruz",
        items: [
          "Hizmeti sağlamak ve sürdürmek için.",
          "Yapay zeka isteklerini işlemek ve sonuçları döndürmek için.",
          "İşlemsel iletişimler göndermek için.",
          "Ürün kalitesini ve güvenilirliğini artırmak için.",
          "Yalnızca ayrı ve isteğe bağlı izninizle: yapay zeka modellerini eğitmek ve geliştirmek için (bkz. 5. bölüm).",
          "Kötüye kullanımı önlemek ve yasal yükümlülüklere uymak için.",
        ],
      },
      {
        title: "4. Yapay Zeka İşleme ve OpenAI",
        paragraph:
          "Gönderilen mesaj metinleri, yanıtlar oluşturmak amacıyla OpenAI API'lerine gönderilebilir; bu işlem ilgili sözleşme korumaları ve platform politikaları kapsamında gerçekleştirilir. GossipAI sohbetlerinizi yapay zeka modellerini eğitmek veya geliştirmek için yalnızca 5. bölümde açıklanan isteğe bağlı izni açmanız durumunda kullanır.",
      },
      {
        title: "5. İsteğe Bağlı Model Eğitimi",
        paragraph:
          "Model eğitimi ayrı ve isteğe bağlı bir izindir; varsayılan olarak kapalıdır. Bu izni yapay zeka veri işlemeye izin verirken veya daha sonra Ayarlar'dan açabilirsiniz. İzni açarsanız, o andan itibaren GossipAI uygulamasında yazdığınız mesajlar ve aldığınız yapay zeka yanıtları GossipAI ekibi tarafından incelenebilir ve GossipAI'ın kullandığı yapay zeka modellerini eğitmek ve geliştirmek için kullanılabilir; bu eğitim yapay zeka hizmet sağlayıcımızla birlikte yapılabilir. WhatsApp'tan içe aktardığınız sohbetler hiçbir zaman dahil edilmez. Bu işleme yalnızca açık rızanıza dayanır. GossipAI'ı kullanmak için bu izin gerekli değildir ve izni vermemek hiçbir özelliği kısıtlamaz. İzni Ayarlar'dan istediğiniz zaman kapatabilirsiniz; bundan sonra GossipAI ekibi sohbetlerinizi görmez ve eğitim için yeni veri kullanılmaz. Bir modeli eğitmek için daha önce kullanılmış veriler o modelden çıkarılamaz.",
      },
      {
        title: "6. Veri Saklama",
        paragraph: "Hesabınızı ve ilişkili verilerinizi uygulamada Ayarlar → Hesap → Hesabımı Sil yolundan hemen kalıcı olarak silebilirsiniz. Sınırlı şifreli operasyonel yedekler silme işleminden sonra 30 gün içinde kaldırılır.",
      },
      {
        title: "7. Veri Güvenliği",
        paragraph:
          "İletimde TLS, güvenli şifre hashleme ve kimlik doğrulamalı erişim kontrolleri dahil standart güvenlik önlemleri kullanıyoruz.",
      },
      {
        title: "8. Üçüncü Taraf Hizmetler",
        items: [
          "Model çıkarımı için OpenAI.",
          "Bulut barındırma altyapı sağlayıcıları.",
          "İşlemsel mesajlar için e-posta teslimat sağlayıcıları.",
          "iOS ve Android sürümleri için uygulama dağıtım platformları.",
        ],
      },
      {
        title: "9. Çocukların Gizliliği",
        paragraph:
          "Hizmet, 13 yaşın altındaki çocuklara (AB'de 16 yaş) yönelik değildir. Çocuklara ait verileri bilerek toplamıyoruz.",
      },
      {
        title: "10. Haklarınız",
        paragraph:
          "Yargı yetkisine bağlı olarak kişisel verilerinize erişim, düzeltme, silme, kısıtlama, itiraz etme ve taşınabilirlik haklarınızı kullanabilirsiniz.",
      },
      {
        title: "11. Uluslararası Transferler",
        paragraph:
          "Hizmete barındırma bölgemizin dışından erişiyorsanız verileriniz gerekli güvencelerle uluslararası olarak aktarılabilir.",
      },
      {
        title: "12. Bu Politikadaki Değişiklikler",
        paragraph:
          'Bu politikayı periyodik olarak güncelleyebilir ve değişiklikleri "Son güncelleme" tarihini güncelleyerek yansıtabiliriz.',
      },
      {
        title: "13. Bize Ulaşın",
        paragraph: "Gizlilik soruları için",
        hasContactLink: true,
        paragraphAfter: "adresine ulaşabilirsiniz.",
      },
      {
        title: "14. KVKK – Kişisel Verilerin Korunması",
        paragraph:
          "Türkiye'de ikamet eden kullanıcılar, 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında aşağıdaki haklara sahiptir: kişisel verilerinin işlenip işlenmediğini öğrenme; işlenmişse buna ilişkin bilgi talep etme; işlenme amacını ve bu amaca uygun kullanılıp kullanılmadığını öğrenme; yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme; eksik veya yanlış işlenmiş verilerin düzeltilmesini isteme; KVKK'nın 7. maddesi çerçevesinde silinmesini veya yok edilmesini talep etme; bu işlemlerin üçüncü kişilere bildirilmesini isteme; işlenen verilerin münhasıran otomatik sistemler aracılığıyla analizi sonucunda aleyhe bir sonuç doğurmasına itiraz etme; kanuna aykırı işleme nedeniyle uğranılan zararın tazminini talep etme. Bu haklarınızı kullanmak için",
        hasContactLink: true,
        contactEmail: "alpermir3@gmail.com",
        paragraphAfter: "adresine yazabilirsiniz.",
      },
    ],
  },

  de: {
    pageTitle: "Datenschutzerklärung",
    lastUpdated: `Zuletzt aktualisiert: ${LAST_UPDATED.de}`,
    backToHome: "Zurück zur Startseite",
    footerRights: "Alle Rechte vorbehalten.",
    footerPrivacy: "Datenschutzerklärung",
    footerTerms: "Nutzungsbedingungen",
    footerCookies: "Cookie-Richtlinie",
    footerRefund: "Rückerstattungsrichtlinie",
    sections: [
      {
        title: "1. Einleitung",
        paragraph:
          'GossipAI betreibt die GossipAI-App und die Website (den "Dienst"). Diese Datenschutzerklärung erläutert, wie wir Ihre Daten erheben, verwenden und schützen.',
      },
      {
        title: "2. Von uns erhobene Daten",
        items: [
          "Kontodaten: Name, E-Mail-Adresse und Passwort-Hash.",
          "Nutzergenerierte Inhalte: von Ihnen freiwillig übermittelte Nachrichtentexte.",
          "Nutzungsdaten: Funktionsinteraktionen und Sitzungsmetadaten.",
          "Gerätedaten: Gerätetyp, Betriebssystemversion, App-Version.",
          "Protokolldaten: IP-Adresse, Browsertyp, Absturzberichte.",
        ],
      },
      {
        title: "3. Verwendung Ihrer Daten",
        items: [
          "Um den Dienst bereitzustellen und aufrechtzuerhalten.",
          "Um KI-Anfragen zu verarbeiten und Ergebnisse zurückzugeben.",
          "Um Transaktionskommunikationen zu senden.",
          "Um Produktqualität und -zuverlässigkeit zu verbessern.",
          "Nur mit Ihrer separaten, optionalen Erlaubnis: um KI-Modelle zu trainieren und zu verbessern (siehe Abschnitt 5).",
          "Um Missbrauch zu verhindern und rechtliche Verpflichtungen zu erfüllen.",
        ],
      },
      {
        title: "4. KI-Verarbeitung & OpenAI",
        paragraph:
          "Übermittelte Nachrichtentexte können unter geltenden vertraglichen Schutzmaßnahmen und Plattformrichtlinien an OpenAI-APIs gesendet werden. GossipAI selbst verwendet Ihre Unterhaltungen nur dann zum Trainieren oder Verbessern von KI-Modellen, wenn Sie die in Abschnitt 5 beschriebene optionale Erlaubnis aktivieren.",
      },
      {
        title: "5. Optionales Modelltraining",
        paragraph:
          "Das Modelltraining ist eine separate, optionale Erlaubnis und standardmäßig deaktiviert. Sie können sie aktivieren, wenn Sie die KI-Datenverarbeitung erlauben, oder später in den Einstellungen. Wenn Sie sie aktivieren, können die Nachrichten, die Sie in der GossipAI-App schreiben, und die KI-Antworten, die Sie ab diesem Zeitpunkt erhalten, vom GossipAI-Team geprüft und zum Trainieren und Verbessern der von GossipAI verwendeten KI-Modelle genutzt werden; dieses Training kann mit unserem KI-Dienstleister erfolgen. Aus WhatsApp importierte Chats sind niemals enthalten. Diese Verarbeitung beruht ausschließlich auf Ihrer Einwilligung. Für die Nutzung von GossipAI ist diese Erlaubnis nicht erforderlich, und eine Ablehnung schränkt keine Funktion ein. Sie können sie jederzeit in den Einstellungen deaktivieren; ab dann sieht das GossipAI-Team Ihre Unterhaltungen nicht mehr und es werden keine neuen Daten für das Training verwendet. Daten, die bereits zum Trainieren eines Modells verwendet wurden, können nicht aus diesem Modell entfernt werden.",
      },
      {
        title: "6. Datenspeicherung",
        paragraph:
          "Sie können Ihr Konto und die zugehörigen Daten sofort dauerhaft in der App unter Einstellungen → Konto → Mein Konto löschen entfernen. Begrenzte verschlüsselte Betriebs-Backups werden innerhalb von 30 Tagen entfernt.",
      },
      {
        title: "7. Datensicherheit",
        paragraph:
          "Wir verwenden Standardsicherheitsmaßnahmen, einschließlich TLS bei der Übertragung, sicherem Passwort-Hashing und authentifizierten Zugriffskontrollen.",
      },
      {
        title: "8. Drittanbieterdienste",
        items: [
          "OpenAI für Modellinferenz.",
          "Anbieter von Cloud-Hosting-Infrastruktur.",
          "E-Mail-Zustellungsanbieter für Transaktionsnachrichten.",
          "App-Vertriebsplattformen für iOS- und Android-Releases.",
        ],
      },
      {
        title: "9. Datenschutz für Kinder",
        paragraph:
          "Der Dienst richtet sich nicht an Kinder unter 13 Jahren (oder 16 Jahren in der EU). Wir erheben wissentlich keine Daten von Kindern.",
      },
      {
        title: "10. Ihre Rechte",
        paragraph:
          "Je nach Zuständigkeit können Sie Auskunft, Berichtigung, Löschung, Einschränkung, Widerspruch und Übertragbarkeit Ihrer personenbezogenen Daten beantragen.",
      },
      {
        title: "11. Internationale Datenübertragungen",
        paragraph:
          "Wenn Sie von außerhalb unserer Hosting-Region auf den Dienst zugreifen, können Ihre Daten mit den erforderlichen Schutzmaßnahmen international übertragen werden.",
      },
      {
        title: "12. Änderungen dieser Richtlinie",
        paragraph:
          'Wir können diese Richtlinie regelmäßig aktualisieren und Änderungen durch eine Aktualisierung des "Zuletzt aktualisiert"-Datums widerspiegeln.',
      },
      {
        title: "13. Kontakt",
        paragraph: "Bei Datenschutzfragen wenden Sie sich bitte an",
        hasContactLink: true,
        paragraphAfter: ".",
      },
    ],
  },

  es: {
    pageTitle: "Política de Privacidad",
    lastUpdated: `Última actualización: ${LAST_UPDATED.es}`,
    backToHome: "Volver al inicio",
    footerRights: "Todos los derechos reservados.",
    footerPrivacy: "Política de Privacidad",
    footerTerms: "Términos de Servicio",
    footerCookies: "Política de Cookies",
    footerRefund: "Política de Reembolsos",
    sections: [
      {
        title: "1. Introducción",
        paragraph:
          'GossipAI opera la aplicación móvil y el sitio web de GossipAI (el "Servicio"). Esta Política de Privacidad explica cómo recopilamos, usamos y protegemos su información.',
      },
      {
        title: "2. Información que recopilamos",
        items: [
          "Datos de cuenta: nombre, dirección de correo electrónico y hash de contraseña.",
          "Contenido generado por el usuario: texto de mensajes que envía voluntariamente.",
          "Datos de uso: interacciones con funciones y metadatos de sesión.",
          "Datos del dispositivo: tipo de dispositivo, versión del SO, versión de la aplicación.",
          "Datos de registro: dirección IP, tipo de navegador, informes de fallos.",
        ],
      },
      {
        title: "3. Cómo usamos su información",
        items: [
          "Para proporcionar y mantener el Servicio.",
          "Para procesar solicitudes de IA y devolver resultados.",
          "Para enviar comunicaciones transaccionales.",
          "Para mejorar la calidad y fiabilidad del producto.",
          "Solo con su permiso independiente y opcional: para entrenar y mejorar modelos de IA (consulte la sección 5).",
          "Para prevenir abusos y cumplir con obligaciones legales.",
        ],
      },
      {
        title: "4. Procesamiento de IA y OpenAI",
        paragraph:
          "El texto de mensajes enviado puede ser transmitido a las APIs de OpenAI para generar respuestas, bajo las protecciones contractuales aplicables y las políticas de la plataforma. GossipAI solo utiliza sus conversaciones para entrenar o mejorar modelos de IA si usted activa el permiso opcional descrito en la sección 5.",
      },
      {
        title: "5. Entrenamiento de modelos opcional",
        paragraph:
          "El entrenamiento de modelos es un permiso independiente y opcional, desactivado de forma predeterminada. Puede activarlo al permitir el procesamiento de datos por IA o más tarde en Ajustes. Si lo activa, los mensajes que escriba en la aplicación GossipAI y las respuestas de la IA que reciba a partir de ese momento podrán ser revisados por el equipo de GossipAI y utilizados para entrenar y mejorar los modelos de IA que utiliza GossipAI; este entrenamiento puede realizarse con nuestro proveedor de servicios de IA. Los chats que importe desde WhatsApp nunca se incluyen. Este tratamiento se basa únicamente en su consentimiento. No necesita este permiso para usar GossipAI y rechazarlo no limita ninguna función. Puede desactivarlo en cualquier momento en Ajustes; a partir de entonces, el equipo de GossipAI ya no verá sus conversaciones y no se utilizarán datos nuevos para el entrenamiento. Los datos que ya se hayan utilizado para entrenar un modelo no pueden eliminarse de ese modelo.",
      },
      {
        title: "6. Retención de datos",
        paragraph:
          "Puedes eliminar permanentemente tu cuenta y los datos asociados de inmediato en la app desde Ajustes → Cuenta → Eliminar mi cuenta. Las copias de seguridad operativas cifradas limitadas se eliminan en un plazo de 30 días.",
      },
      {
        title: "7. Seguridad de datos",
        paragraph:
          "Utilizamos medidas de seguridad estándar que incluyen TLS en tránsito, hash seguro de contraseñas y controles de acceso autenticados.",
      },
      {
        title: "8. Servicios de terceros",
        items: [
          "OpenAI para inferencia de modelos.",
          "Proveedores de infraestructura de alojamiento en la nube.",
          "Proveedores de entrega de correo electrónico para mensajes transaccionales.",
          "Plataformas de distribución de aplicaciones para versiones iOS y Android.",
        ],
      },
      {
        title: "9. Privacidad de los menores",
        paragraph:
          "El Servicio no está dirigido a menores de 13 años (o 16 años en la UE). No recopilamos conscientemente datos de menores.",
      },
      {
        title: "10. Sus derechos",
        paragraph:
          "Dependiendo de la jurisdicción, puede solicitar acceso, corrección, eliminación, restricción, oposición y portabilidad de sus datos personales.",
      },
      {
        title: "11. Transferencias internacionales",
        paragraph:
          "Si accede al Servicio desde fuera de nuestra región de alojamiento, sus datos pueden transferirse internacionalmente con las salvaguardas requeridas.",
      },
      {
        title: "12. Cambios en esta política",
        paragraph:
          'Podemos actualizar esta política periódicamente y reflejar los cambios actualizando la fecha de "Última actualización".',
      },
      {
        title: "13. Contáctenos",
        paragraph: "Para preguntas sobre privacidad, escríbanos a",
        hasContactLink: true,
        paragraphAfter: ".",
      },
    ],
  },
};
