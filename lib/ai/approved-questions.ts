// Only explicitly reviewed questions can spend model quota. Never forward visitor text.
const catalog = [
  ["Ali hangi projeler üzerinde çalıştı?", "Projeleri", "Projeler", "Ali'nin projeleri neler?", "TruvaLens ne işe yarıyor?", "Fast Chat nedir?", "Fast Chat ne işe yarıyor?", "Yoklama sistemi nasıl çalışıyor?", "TruvaLens nedir?", "Ali hangi teknolojilerle çalışıyor?", "Ali hangi alanlarda çalışıyor?", "Ali ne iş yapıyor?", "RabbitMQ hangi projelerde kullanılıyor?"],
  ["Hangi teknolojileri kullanıyor?", "Ali hangi teknolojileri kullanıyor?", "Teknik yetenekleri neler?"],
  ["Ali kimdir?", "Ali Köroğlu kimdir?", "Ali'nin deneyimi nedir?"],
  ["What projects has Ali built?", "What technologies are used in this portfolio?", "Who is Ali?"],
].flat();
const normalize=(s:string)=>s.normalize("NFKC").trim().toLocaleLowerCase("tr").replace(/[?.!]+$/,"").replace(/\s+/g," ");
export function approvedQuestion(input:string) {
  return catalog.find(q=>normalize(q)===normalize(input));
}
export const blockedMedia = /(?:kod|code|script|snippet|resim|görsel|gorsel|çiz|fotoğraf|fotograf|video|animasyon|müzik|ses üret|image|picture|photo|draw|render|audio|generate|create|prompt|logo|illustrat|svg|base64|json|html|üret|oluştur)/iu;
