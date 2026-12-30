const messages: Record<string, string> = {
  "Profile saved successfully.": "Profil kaydedildi.",
  "Hero saved successfully.": "Açılış bölümü kaydedildi.",
  "Settings saved successfully.": "Ayarlar kaydedildi.",
  "Message marked as read.": "Mesaj okundu olarak işaretlendi.",
  "Message marked as unread.": "Mesaj okunmadı olarak işaretlendi.",
  "Message archived.": "Mesaj arşivlendi.",
  "Message deleted.": "Mesaj silindi.",
  "Message moved to inbox.": "Mesaj gelen kutusuna taşındı.",
  "Other active sessions were revoked.": "Diğer açık oturumlar kapatıldı.",
  "Email address updated.": "E-posta adresi güncellendi.",
  "Password changed. Please sign in again.":
    "Parola değiştirildi. Lütfen tekrar giriş yapın.",
  "Current password is required.": "Mevcut parola gerekli.",
  "New password must be at least 12 characters.":
    "Yeni parola en az 12 karakter olmalı.",
  "Please confirm the new password.": "Yeni parolayı doğrulayın.",
  "New password confirmation does not match.": "Yeni parolalar eşleşmiyor.",
  "Admin account is not active.": "Yönetici hesabı aktif değil.",
  "Current password is incorrect.": "Mevcut parola yanlış.",
  "New password must be different from the current password.":
    "Yeni parola eskisinden farklı olmalı.",
  "New email must be different from the current email.":
    "Yeni adres mevcut e-posta adresinden farklı olmalı.",
  "That email address is already used by another admin account.":
    "Bu e-posta başka bir yönetici hesabına ait.",
  "Enter a valid email address.": "Geçerli bir e-posta adresi girin.",
  "Enter a valid HTTPS URL.": "Geçerli bir HTTPS bağlantısı girin.",
  "Enter a valid public asset path.": "Geçerli bir dosya yolu girin.",
  "Enter an HTTPS URL or public asset path.":
    "HTTPS bağlantısı veya dosya yolu girin.",
  "Enter HTTPS, mailto, or public asset path.":
    "HTTPS bağlantısı, mailto adresi veya dosya yolu girin.",
  "Only image files and PDF documents are allowed.":
    "Yalnızca görsel ve PDF yükleyebilirsiniz.",
  "Image files must be 5MB or smaller.": "Görseller en fazla 5 MB olabilir.",
  "PDF files must be 10MB or smaller.":
    "PDF dosyaları en fazla 10 MB olabilir.",
  "You do not have permission to upload files.": "Yükleme yetkiniz yok.",
  "Choose a file to upload.": "Yüklenecek dosyayı seçin.",
  "Media uploaded successfully.": "Medya yüklendi.",
};
for (const [en, tr] of [
  ["Project", "Proje"],
  ["Experience", "Deneyim"],
  ["Skill group", "Yetenek grubu"],
  ["Highlight", "Öne çıkan içerik"],
]) {
  for (const [action, verb] of [
    ["created", "oluşturuldu"],
    ["updated", "güncellendi"],
    ["deleted", "silindi"],
  ]) {
    messages[en + " " + action + " successfully."] = tr + " " + verb + ".";
  }
}
export function feedback(message: string, tr: boolean) {
  if (Object.hasOwn(messages, message)) return tr ? messages[message] : message;
  const found = Object.entries(messages).find(([, v]) => v === message);
  if (found) return tr ? message : found[0];
  if (tr && message.endsWith(" is required."))
    return "Lütfen zorunlu alanları doldurun.";
  return message;
}
