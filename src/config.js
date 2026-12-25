/* =====================================================================
   CẤU HÌNH GAME "TIỆM TRÀ SỮA ĐÊM ĐÔNG 3D"
   ---------------------------------------------------------------------
   Cách gắn ảnh 2 đứa cố định:
   1. Tạo thư mục `public/photos/` và bỏ 3 ảnh vào (anh1.jpg, anh2.jpg, anh3.jpg)
   2. Điền "/photos/anh1.jpg" vào mục `src` bên dưới (hoặc dán link ảnh online).
   Ảnh #1 cũng sẽ hiện trên khung Polaroid 3D đặt trên quầy bar!
   ===================================================================== */
export const GAME_CONFIG = {
  girlfriendName: "Bibo",
  boyfriendName: "Dabo",
  loveStartDate: "2022-06-01", // 01/06/2022

  couplePhotos: [
    {
      id: "photo-1",
      src: "/photos/anh1.jpg", // Ví dụ: "/photos/anh1.jpg"
      title: "Kỷ niệm #1 · Đêm Đông Ấm Áp",
      caption: "Tấm ảnh anh thích ngắm nhất mỗi khi nhớ em 💖",
      fallbackEmoji: "💑",
    },
    {
      id: "photo-2",
      src: "/photos/anh2.jpg", // Ví dụ: "/photos/anh2.jpg"
      title: "Kỷ niệm #2 · Hạnh phúc của 2 đứa",
      caption: "Chỉ cần thấy em cười là mọi muộn phiền của anh tan biến hết 🍜✨",
      fallbackEmoji: "🧋",
    },
    {
      id: "photo-3",
      src: "/photos/anh3.jpg", // Ví dụ: "/photos/anh3.jpg"
      title: "Kỷ niệm #3 · Giáng Sinh Bên Em",
      caption: "Mong mùa Noel nào chúng mình cũng nắm tay nhau đi qua thật bình yên 🎄",
      fallbackEmoji: "❄️",
    },
  ],

  /* ---------------- THỰC ĐƠN ---------------- */
  menu: {
    bases: [
      { id: "milktea", label: "Trà Sữa", icon: "🧋", color: 0xd9a074 },
      { id: "matcha", label: "Matcha", icon: "🍵", color: 0x86c166 },
      { id: "strawberry", label: "Trà Dâu", icon: "🍓", color: 0xff8fab },
      { id: "taro", label: "Khoai Môn", icon: "🍠", color: 0xb79ced },
      { id: "cocoa", label: "Cacao", icon: "🍫", color: 0x7b4a32 },
    ],
    sugars: [30, 50, 70, 100],
    ices: [
      { id: "none", label: "Không đá", count: 0 },
      { id: "less", label: "Ít đá", count: 2 },
      { id: "normal", label: "Đá vừa", count: 4 },
    ],
    toppings: [
      { id: "black_pearl", label: "Trân Châu Đen", icon: "⚫", color: 0x2b1818, shape: "sphere" },
      { id: "white_pearl", label: "Trân Châu Trắng", icon: "⚪", color: 0xfff3e2, shape: "sphere" },
      { id: "strawberry_jelly", label: "Thạch Dâu", icon: "🍓", color: 0xff4d6d, shape: "cube" },
      { id: "pudding", label: "Pudding", icon: "🍮", color: 0xf6c453, shape: "cube" },
    ],
    foams: [
      { id: "none", label: "Không kem", icon: "🚫", color: null },
      { id: "cheese", label: "Kem Cheese", icon: "🧀", color: 0xfff3c4 },
      { id: "whip", label: "Kem Tươi", icon: "🍦", color: 0xffffff },
      { id: "love", label: "Topping 'Hết Dỗi'", icon: "💖", color: 0xffb3c6 },
    ],
    decos: [
      { id: "none", label: "Không rắc", icon: "🚫", color: null },
      { id: "star", label: "Rắc Sao", icon: "⭐", color: 0xffd166 },
      { id: "candy", label: "Kẹo Gậy", icon: "🍬", color: 0xff4d6d },
      { id: "heart", label: "Tim Hồng", icon: "💗", color: 0xff5c8a },
    ],
    stickers: [
      { id: "none", label: "Không dán", text: "" },
      { id: "forgive", label: "Hết dỗi 🤍", text: "Hết dỗi 🤍" },
      { id: "silly", label: "Đồ ngốc 😤", text: "Đồ ngốc 😤" },
      { id: "love", label: "Yêu anh 💖", text: "Yêu anh 💖" },
      { id: "warm", label: "Uống cho ấm 🧣", text: "Uống cho ấm 🧣" },
    ],
  },

  customers: {
    cat: { name: "Mèo Mochi", emoji: "🐱" },
    bunny: { name: "Thỏ Bông", emoji: "🐰" },
    penguin: { name: "Cánh Cụt Pip", emoji: "🐧" },
    bear: { name: "Gấu Bơ", emoji: "🐻" },
    boyfriend: { name: "Dabi", emoji: "🥺" },
  },

  // Khách thú chờ tối đa bao nhiêu giây (hết giờ chỉ bị ít xu tip, KHÔNG thua game)
  patienceSeconds: 75,

  /* ---------------- 7 KHÁCH TRONG CA ĐÊM ---------------- */
  // deco = null nghĩa là khách không yêu cầu rắc gì (không bị trừ điểm)
  orders: [
    {
      customer: "cat",
      base: "milktea", sugar: 50, ice: "less", topping: "black_pearl", foam: "none", deco: null,
      line: "Meo~ Cho Mochi 1 ly trà sữa trân châu đen, 50% đường, ít đá nha! 🐾",
      thanks: "Meooo ngon quá! Mochi cho chủ quán 1 cái ôm bằng chân nè 🐱💕",
      review: "Trà sữa 10 điểm, mỗi tội ông khách áo xanh ngoài cửa cứ đứng nhìn chủ quán đắm đuối 🐱",
    },
    {
      customer: "boyfriend",
      base: "milktea", sugar: 70, ice: "normal", topping: "black_pearl", foam: "cheese", deco: null,
      line: "Ngoài trời lạnh quá... Chủ quán cho anh 1 ly Trà Sữa Truyền Thống 70% đường + Trân Châu Đen + Kem Cheese để anh lấy can đảm xin lỗi em nha 🥺",
      thanks: "Ưmm ngon xỉu!! Cảm ơn chủ quán xinh đẹp, anh gửi 'tiền tip' là Tấm Ảnh Kỷ Niệm #1 của hai đứa mình nè! 💖",
      review: "Chủ quán pha trà sữa ngon nhất hệ mặt trời, lại còn xinh nữa — chấm 1000 sao! 🥺💖",
      photoIdx: 0,
      forgiveness: 33,
    },
    {
      customer: "bunny",
      base: "strawberry", sugar: 100, ice: "less", topping: "strawberry_jelly", foam: "whip", deco: "heart",
      line: "Thỏ Bông mê màu hồng! Trà dâu 100% đường, ít đá, thạch dâu, kem tươi, rắc tim nhaaa 💗",
      thanks: "Hồng hồng xinh xinh quá đi! Thỏ yêu chủ quán nhất luôn 🐰💗",
      review: "Quán siêu dễ thương, trà dâu ngọt xỉu đúng gu Thỏ Bông! Sẽ rủ cả rừng tới ủng hộ 🐰",
    },
    {
      customer: "penguin",
      base: "taro", sugar: 30, ice: "normal", topping: "white_pearl", foam: "none", deco: "star",
      line: "Pip ở Nam Cực nên thích lạnh: khoai môn 30% đường, đá vừa, trân châu trắng, rắc sao ⭐",
      thanks: "Quá đã! Mát lạnh như ở nhà luôn! Pip vỗ cánh khen chủ quán 🐧✨",
      review: "Đá mát lạnh, khoai môn béo thơm! Khuyên chủ quán mau tha thứ cho anh áo xanh đi nha 🐧❄️",
    },
    {
      customer: "boyfriend",
      base: "matcha", sugar: 50, ice: "less", topping: "strawberry_jelly", foam: "cheese", deco: null,
      line: "Uống xong ấm hẳn luôn! Cho anh thêm 1 ly Matcha 50% đường, ít đá, Thạch Dâu + Kem Cheese dành tặng công chúa hay dỗi của anh nha 🍵✨",
      thanks: "Chuẩn vị 10/10 luôn! Anh biết lỗi rồi mà, đừng phồng má nữa nha... Tặng em Tấm Ảnh Kỷ Niệm #2 nè! 🥰",
      review: "Uống ly thứ 2 rồi mà vẫn muốn đứng đây ngắm chủ quán mãi không muốn về 🥰🍵",
      photoIdx: 1,
      forgiveness: 33,
    },
    {
      customer: "bear",
      base: "cocoa", sugar: 70, ice: "none", topping: "pudding", foam: "whip", deco: "candy",
      line: "Gấu Bơ muốn cacao không đá, 70% đường, pudding, kem tươi, rắc kẹo gậy 🍬",
      thanks: "Ngọt ấm áp như mùa đông! Gấu Bơ ôm chủ quán một cái thật chặt 🐻🍫",
      review: "Cacao nóng hổi, pudding núng nính! Đêm Noel ghé quán này là ấm nhất quả đất 🐻✨",
    },
    {
      customer: "boyfriend",
      base: "strawberry", sugar: 70, ice: "less", topping: "white_pearl", foam: "love", deco: "heart",
      line: "Ly cuối đặc biệt nhất đêm Noel: Trà Dâu 70% đường, ít đá, Trân Châu Trắng + Topping 'Hết Dỗi' 💖 + rắc tim — pha xong ngồi uống chung với anh nhé!",
      thanks: "Tuyệt vời ông mặt trời! Chủ quán chính thức nhận lời hết dỗi rồi nha! Merry Christmas công chúa của anh! 🎄💖",
      review: "Khách VIP đã chính thức được chủ quán hết dỗi! Hẹn hò Noel thôi công chúa ơi 🎄💖",
      photoIdx: 2,
      forgiveness: 34,
    },
  ],

  /* ---------------- CỬA HÀNG TRANG TRÍ (mua bằng xu) ---------------- */
  decorShop: [
    { id: "snowman", label: "Người Tuyết Mini", icon: "⛄", price: 20 },
    { id: "giftPile", label: "Núi Quà Noel", icon: "🎁", price: 30 },
    { id: "sleepingCat", label: "Mèo Ngủ Trên Quầy", icon: "🐱", price: 40 },
    { id: "bigTree", label: "Cây Thông Lấp Lánh", icon: "🎄", price: 60 },
  ],

  /* ---------------- PHỤ KIỆN 3D CHO ANH NGƯỜI YÊU ĐỘI ---------------- */
  accessoryShop: [
    { id: "antlers", label: "Sừng Tuần Lộc", icon: "🦌", price: 25 },
    { id: "catEars", label: "Tai Mèo Mochi", icon: "🐱", price: 30 },
    { id: "shades", label: "Kính Râm Ngầu", icon: "😎", price: 35 },
    { id: "crown", label: "Vương Miện Vàng", icon: "👑", price: 50 },
  ],

  pokeLines: {
    boyfriend: [
      "Ơ đừng chọc má anh mà, nhột lắm 🥺",
      "Chọc nữa là anh đòi ôm thật đó 😤💖",
      "Hihi pha trà sữa đi chứ đừng ghẹo anh nữa~",
    ],
    cat: ["Meo meo~ Đừng gãi cằm Mochi, buồn ngủ mất! 🐱"],
    bunny: ["Hihi đừng kéo tai Thỏ Bông nha! 🐰"],
    penguin: ["Pip! Nhột cánh quá đi! 🐧❄️"],
    bear: ["Gấu Bơ mập mạp mềm lắm đúng hông? 🐻"],
  },

  finalLetter:
    "Merry Christmas công chúa của anh! Xin lỗi em vì đôi lúc anh hơi vô tâm làm em buồn. Cảm ơn em đã luôn dịu dàng, đáng yêu và ở bên anh. Chúc mùa Giáng Sinh này của em thật nhiều tiếng cười, trà sữa uống thả ga và lúc nào cũng được anh yêu thương thật nhiều! 🎄💖",

  replyMessage:
    "Em vừa phá đảo ca làm đêm Noel ở tiệm trà sữa 3D của anh rồi nè 🧋💖 Hết dỗi rồi, mau đi mua trà sữa thật với dẫn em đi chơi Giáng Sinh đi! 🎄✨",
};
