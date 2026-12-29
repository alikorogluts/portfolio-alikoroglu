export type Inquiry = {name:string;email:string;message:string;subject?:string;job?:boolean};

const instructions = {
  weekly:"Aşağıdaki rakamlar tamamlanan haftaya aittir. İş birliği sayısı asistan taleplerinin içindedir.",
  contact:"İletişim formuna yeni bir mesaj geldi.",
  lead:"Bir ziyaretçi sohbetten iletişim talebi gönderdi.",
  password:"Yönetici parolası değişti. Bu işlemi siz yapmadıysanız hemen hesabınızı kontrol edin.",
  email:"Yönetici e-posta adresi değişti. Bu işlemi siz yapmadıysanız hemen hesabınızı kontrol edin.",
  assistant:"Asistan bir isteği tamamlayamadı. Panelde hata sayılarını ve servis ayarlarını kontrol edin.",
  quota:"Yeni Gemini yanıtları sınır kalkana kadar kısıtlanabilir. Site bilgileri ve önbellek kullanılmaya devam eder.",
  storage:"Bir talep veritabanına kaydedilemedi. Ziyaretçiye hata gösterildi. Veritabanı bağlantısını ve sunucu kayıtlarını kontrol edin.",
  github:"Proje listesi GitHub’dan alınamadı. Bağlantıyı ve erişim izinlerini kontrol edip yeniden deneyin."
};

export function ownerMessage(event:keyof typeof instructions,title:string,url:string,summary:string,inquiry?:Inquiry){
  const label=inquiry?.job?"Yeni iş veya proje teklifi":title;
  const clean=(value:string)=>value.replace(/[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g," ").trim();
  const lines=[instructions[event],summary];
  if(inquiry){
    lines.push("Gönderen • "+clean(inquiry.name),"E-posta • "+inquiry.email);
    if(inquiry.subject)lines.push("Konu • "+clean(inquiry.subject));
    lines.push("\nZiyaretçinin mesajı",clean(inquiry.message).split("\n").map(line=>"> "+line).join("\n")||"> Ek not bırakılmadı.",
      "\nYanıtlamak için e-posta uygulamanızda Yanıtla’yı seçin. Alıcı adresini göndermeden önce kontrol edin.");
  }
  lines.push("\nYönetim panelinde inceleyin",url);
  return {subject:"Portfolyo · "+label,text:lines.filter(Boolean).join("\n"),
    ...(inquiry?{reply_to:inquiry.email}:{})};
}
