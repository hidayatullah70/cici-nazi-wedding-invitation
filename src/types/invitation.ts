export interface LoveStoryChapter {
  title: string;
  body: string;
}

export interface GiftAccount {
  id: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
}

export interface InvitationConfig {
  coupleShortTitle: string;
  coverKicker: string;
  coverHeadline: string;
  weddingDateISO: string; // YYYY-MM-DD
  quoteText: string;
  quoteSource: string;
  groomFullName: string;
  groomOrderLabel: string;
  groomParents: string;
  brideFullName: string;
  brideOrderLabel: string;
  brideParents: string;
  akadTime: string;
  resepsiTime: string;
  venueTitle: string;
  venueAddress: string;
  mapsUrl: string;
  loveStory: LoveStoryChapter[];
  giftIntro: string;
  giftAccounts: GiftAccount[];
  qrisLabel: string;
  qrisPayload: string;
  qrisImageUrl: string;
  groomPhotoUrl: string;
  bridePhotoUrl: string;
  rsvpIntro: string;
  closingHeadline: string;
  closingSubtext: string;
  googleSheetId: string;
  googleSheetUrl: string;
  googleSheetTitle: string;
}

export type AttendanceStatus = 'hadir' | 'tidak_hadir' | 'ragu';

export interface GuestRsvp {
  id: string;
  guestName: string;
  attendance: AttendanceStatus;
  guestCount: number;
  message: string;
  syncedToSheet: boolean;
  createdAt: Date | null;
}

export const DEFAULT_MEDIA_ASSETS = {
  musicMp4: '/assets/aistudio/akhirnya_kami_menikah_7e60b2d2.mp4',
  coverWindowCouple: '/src/assets/images/cover_window_couple_1797423414483.jpg',
  groomPortrait: '/src/assets/images/groom_stamp_portrait_1797423418563.jpg',
  bridePortrait: '/src/assets/images/bride_stamp_portrait_1797423417409.jpg',
  loveStoryGroomPhone: '/src/assets/images/love_story_groom_phone_1797423419953.jpg',
  loveStoryBridePhone: '/src/assets/images/love_story_bride_phone_1797423423094.jpg',
  closingCoupleTogether: '/src/assets/images/closing_couple_together_1797423424744.jpg',
};

export const DEFAULT_INVITATION_CONFIG: InvitationConfig = {
  coupleShortTitle: 'CICI & NAZI',
  coverKicker: 'YOU ARE INVITED',
  coverHeadline: 'AKHIRNYA KAMI MENIKAH.',
  weddingDateISO: '2027-05-29',
  quoteText:
    'Dan di antara tanda-tanda (kebesaran)-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang. Sesungguhnya pada yang demikian itu benar-benar terdapat tanda-tanda (kebesaran Allah) bagi kaum yang berpikir.',
  quoteSource: 'QS. Ar-Rum : 21',
  groomFullName: 'NAZI RINALDI',
  groomOrderLabel: 'Putera Dari',
  groomParents: 'Bapak Nawawi & Ibu Nurhayati',
  brideFullName: 'CICI PRIHARTINI',
  brideOrderLabel: 'Puteri Dari',
  brideParents: 'Bapak Jumanto & Ibu Warsih',
  akadTime: 'Pukul 08.00 - 10.00 WIB',
  resepsiTime: 'Pukul 10.00 - 15.00 WIB',
  venueTitle: 'Di Kediaman Mempelai Wanita',
  venueAddress: 'Jalan Poris Plawad, Kota Tangerang, Banten',
  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=Jalan+Poris+Plawad+Kota+Tangerang+Banten',
  loveStory: [
    {
      title: 'Where It All Began',
      body: 'Berawal dari perkenalan sederhana, dua hati perlahan menemukan kenyamanan yang hangat. Percakapan singkat berubah menjadi cerita panjang yang menumbuhkan rasa di antara kami.',
    },
    {
      title: 'Miles Apart, Hearts Together',
      body: 'Rindu, waktu, dan kesibukan menjadi bagian dari perjalanan kami. Kami belajar saling percaya, menjaga komitmen, dan meyakini bahwa sejauh apa pun langkah, hati tetap berdekatan.',
    },
    {
      title: 'Finally, Together',
      body: 'Kini, tak ada lagi jarak yang harus kami hitung. Dua hati akhirnya dipersatukan dalam ikatan suci pernikahan. Perjalanan baru kami dimulai, bersama untuk selamanya.',
    },
  ],
  giftIntro:
    'Kehadiran dan doa restu dari orang-orang terkasih adalah hadiah terindah bagi kami. Bagi yang ingin memberikan tanda kasih, dapat melalui:',
  giftAccounts: [
    {
      id: 'acc-1',
      bankName: 'BCA',
      accountNumber: '7120856241',
      accountHolder: 'Cici Prihartini',
    },
    {
      id: 'acc-2',
      bankName: 'BCA',
      accountNumber: '7120483910',
      accountHolder: 'Nazi Rinaldi',
    },
  ],
  qrisLabel: 'QRIS Tanda Kasih — Cici & Nazi',
  qrisPayload: 'CICI-PRIHARTINI-NAZI-RINALDI-WEDDING-GIFT-20270529',
  qrisImageUrl: '',
  groomPhotoUrl: '',
  bridePhotoUrl: '',
  rsvpIntro:
    'Merupakan suatu kehormatan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir untuk menjadi bagian dari hari bahagia kami. Mohon konfirmasikan kehadiran Anda melalui formulir RSVP yang tersedia.',
  closingHeadline: 'SEE YOU AT OUR WEDDING DAY!',
  closingSubtext:
    'Kehadiran dan doa restu Anda akan menjadi kebahagiaan yang berarti bagi kami.',
  googleSheetId: '',
  googleSheetUrl: '',
  googleSheetTitle: '',
};
