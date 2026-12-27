// The story page, in English and Vietnamese.

export const VERSION = "2.0.1";

// The language that the player chose on the site. The site and all its games share this key.
const LANGUAGE_KEY = "gamimato/lang";

export function readLanguage() {
  let chosen = null;
  try { chosen = localStorage.getItem(LANGUAGE_KEY); } catch { /* Storage is blocked. */ }
  return (chosen ?? navigator.language).startsWith("vi") ? "vi" : "en";
}

export function saveLanguage(language) {
  try { localStorage.setItem(LANGUAGE_KEY, language); } catch { /* Storage is blocked: not kept. */ }
}

export const STORY = {
  en: {
    link: "Story",
    title: "The story",
    other: "Tiếng Việt",
    back: "Back",
    parts: [
      {
        title: "It started with a little boy",
        text: "Random Chess began in March 2021 as a small app that a father quickly made for his son. It shuffles a whole chess board, so that you can play with friends anytime, anywhere.",
      },
      {
        title: "Random Board",
        text: "Maximum fun and slightly unfair: the mode that little kids love. All the pieces are mixed, and pawns can stand in either row. There are only two rules. The king is never in the front row, and the bishops stand on different colors. Black and White start differently almost every time.",
      },
      {
        title: "Chess960",
        text: "The challenge for serious players, recognized by FIDE. The pawns stay where you know them, and only the back row is mixed. The king stands between the two rooks, the bishops are on different colors, and Black mirrors White. This app plays it without castling.",
      },
      {
        title: "Two players, one device",
        text: "Put the phone or tablet between you and play face to face. Drag a piece or tap it, and undo as often as you like. Play a game to the end to see a small surprise.",
      },
    ],
    notes: [
      "Free, with no ads and no purchases. Your current game is saved on this device only. The site counts visits, games started and games finished, without names or cookies.",
      `Version ${VERSION}`,
    ],
  },
  vi: {
    link: "Câu chuyện",
    title: "Câu chuyện",
    other: "English",
    back: "Quay lại",
    parts: [
      {
        title: "Bắt đầu từ một cậu bé",
        text: "Random Chess ra đời tháng 3 năm 2021, là ứng dụng nhỏ mà một người bố làm nhanh cho con trai mình. Ứng dụng xáo cả bàn cờ, để bạn chơi với bạn bè mọi lúc, mọi nơi.",
      },
      {
        title: "Random Board",
        text: "Vui hết cỡ và hơi \"bất công\": kiểu chơi trẻ nhỏ mê nhất. Tất cả các quân đều bị xáo, tốt có thể đứng ở cả hai hàng. Chỉ có hai luật: vua không đứng ở hàng trước, và hai quân tượng đứng ở hai ô khác màu. Hầu như ván nào hai bên cũng có thế cờ khác nhau.",
      },
      {
        title: "Chess960",
        text: "Thử thách cho người chơi nghiêm túc, được FIDE công nhận. Tốt vẫn đứng chỗ cũ, chỉ hàng sau bị xáo. Vua đứng giữa hai xe, hai tượng khác màu ô, và quân đen đối xứng với quân trắng. Ứng dụng này không có nhập thành.",
      },
      {
        title: "Hai người, một máy",
        text: "Đặt điện thoại hoặc máy tính bảng ở giữa và ngồi đối diện nhau. Kéo hoặc chạm để đi quân, đi lại bao nhiêu lần cũng được. Chơi hết ván để thấy một bất ngờ nhỏ.",
      },
    ],
    notes: [
      "Miễn phí, không quảng cáo, không bán vật phẩm. Ván cờ đang chơi chỉ được lưu trên máy này. Trang web đếm lượt truy cập, số ván bắt đầu và kết thúc, không dùng tên hay cookie.",
      `Phiên bản ${VERSION}`,
    ],
  },
};
