import { Demographic, Language } from "./types";

export const translations: Record<Language, {
  title: string;
  poweredBy: string;
  step1Title: string;
  step1Desc: string;
  uploadPlaceholder: string;
  supports: string;
  changeImage: string;
  step2Title: string;
  step2Desc: string;
  aspectRatioTitle: string;
  aspectRatios: {
    landscape: string;
    portrait: string;
  };
  pipelineTitle: string;
  pipelineSteps: string[];
  generateBtn: string;
  generatingBtn: string;
  finalTitle: string;
  finalMeta: string;
  timelineTitle: string;
  scene: string;
  downloadClip: string;
  downloadFull: string;
  merging: string;
  status: {
    pending: string;
    generating_image: string;
    image_ready: string;
    generating_video: string;
    video_ready: string;
    error: string;
  };
  demographics: Record<Demographic, string>;
}> = {
  en: {
    title: "AdGen",
    poweredBy: "Powered by Gemini Nano & Veo",
    step1Title: "Product Source",
    step1Desc: "Upload a static product shot. We'll handle the rest.",
    uploadPlaceholder: "Click to Upload Product",
    supports: "Supports JPG, PNG",
    changeImage: "Change Image",
    step2Title: "Target Audience",
    step2Desc: "Select who this commercial is for to tailor the vibe.",
    aspectRatioTitle: "Video Format",
    aspectRatios: {
      landscape: "Landscape (16:9)",
      portrait: "Portrait (9:16)"
    },
    pipelineTitle: "Generation Pipeline",
    pipelineSteps: [
      "Analyze product & remove background",
      "Generate 5-shot storyboard (Gemini Flash)",
      "Synthesize Hi-Fi frames (Gemini Nano)",
      "Render 720p Motion (Veo 3.1)"
    ],
    generateBtn: "Generate 20s Commercial",
    generatingBtn: "Generating Commercial...",
    finalTitle: "Final Commercial",
    finalMeta: "Total Runtime: 20s • 720p HD • Veo Generated",
    timelineTitle: "Production Timeline",
    scene: "SCENE",
    downloadClip: "Download Clip",
    downloadFull: "Download Full Commercial",
    merging: "Merging...",
    status: {
      pending: "Queued",
      generating_image: "Imaging",
      image_ready: "Image Ready",
      generating_video: "Animating",
      video_ready: "Done",
      error: "Error"
    },
    demographics: {
      [Demographic.YOUNG_FEMALE]: "Young Female",
      [Demographic.YOUNG_MALE]: "Young Male",
      [Demographic.CHILD_FEMALE]: "Child Female",
      [Demographic.CHILD_MALE]: "Child Male",
      [Demographic.MIDDLE_AGED_FEMALE]: "Middle-aged Female",
      [Demographic.MIDDLE_AGED_MALE]: "Middle-aged Male",
      [Demographic.ELDERLY_FEMALE]: "Elderly Female",
      [Demographic.ELDERLY_MALE]: "Elderly Male",
    }
  },
  zh: {
    title: "广告生成器",
    poweredBy: "由 Gemini Nano & Veo 驱动",
    step1Title: "产品素材",
    step1Desc: "上传一张静态产品照片，剩下的交给我们。",
    uploadPlaceholder: "点击上传产品图",
    supports: "支持 JPG, PNG",
    changeImage: "更换图片",
    step2Title: "目标受众",
    step2Desc: "选择广告的目标受众以定制风格。",
    aspectRatioTitle: "视频比例",
    aspectRatios: {
      landscape: "横屏 (16:9)",
      portrait: "竖屏 (9:16)"
    },
    pipelineTitle: "生成流程",
    pipelineSteps: [
      "分析产品 & 移除背景",
      "生成 5 镜头分镜脚本 (Gemini Flash)",
      "合成高保真画面 (Gemini Nano)",
      "渲染 720p 动态视频 (Veo 3.1)"
    ],
    generateBtn: "生成 20秒 商业广告",
    generatingBtn: "正在生成广告...",
    finalTitle: "最终成片",
    finalMeta: "总时长: 20秒 • 720p 高清 • Veo 生成",
    timelineTitle: "制作时间轴",
    scene: "场景",
    downloadClip: "下载片段",
    downloadFull: "下载完整广告",
    merging: "合成中...",
    status: {
      pending: "排队中",
      generating_image: "绘图中",
      image_ready: "图片就绪",
      generating_video: "动画中",
      video_ready: "完成",
      error: "错误"
    },
    demographics: {
      [Demographic.YOUNG_FEMALE]: "年轻女性",
      [Demographic.YOUNG_MALE]: "年轻男性",
      [Demographic.CHILD_FEMALE]: "女童",
      [Demographic.CHILD_MALE]: "男童",
      [Demographic.MIDDLE_AGED_FEMALE]: "中年女性",
      [Demographic.MIDDLE_AGED_MALE]: "中年男性",
      [Demographic.ELDERLY_FEMALE]: "老年女性",
      [Demographic.ELDERLY_MALE]: "老年男性",
    }
  },
  vi: {
    title: "AdGen",
    poweredBy: "Cung cấp bởi Gemini Nano & Veo",
    step1Title: "Nguồn sản phẩm",
    step1Desc: "Tải lên ảnh tĩnh sản phẩm. Chúng tôi sẽ lo phần còn lại.",
    uploadPlaceholder: "Nhấn để tải ảnh lên",
    supports: "Hỗ trợ JPG, PNG",
    changeImage: "Đổi ảnh",
    step2Title: "Khách hàng mục tiêu",
    step2Desc: "Chọn đối tượng quảng cáo để điều chỉnh phong cách.",
    aspectRatioTitle: "Tỷ lệ khung hình",
    aspectRatios: {
      landscape: "Ngang (16:9)",
      portrait: "Dọc (9:16)"
    },
    pipelineTitle: "Quy trình tạo",
    pipelineSteps: [
      "Phân tích sản phẩm & xóa phông",
      "Tạo kịch bản 5 cảnh (Gemini Flash)",
      "Tổng hợp khung hình Hi-Fi (Gemini Nano)",
      "Kết xuất chuyển động 720p (Veo 3.1)"
    ],
    generateBtn: "Tạo Quảng cáo 20s",
    generatingBtn: "Đang tạo...",
    finalTitle: "Quảng cáo hoàn chỉnh",
    finalMeta: "Tổng thời lượng: 20s • 720p HD • Tạo bởi Veo",
    timelineTitle: "Dòng thời gian sản xuất",
    scene: "CẢNH",
    downloadClip: "Tải clip",
    downloadFull: "Tải video đầy đủ",
    merging: "Đang gộp...",
    status: {
      pending: "Đang chờ",
      generating_image: "Tạo ảnh",
      image_ready: "Ảnh xong",
      generating_video: "Tạo video",
      video_ready: "Xong",
      error: "Lỗi"
    },
    demographics: {
      [Demographic.YOUNG_FEMALE]: "Nữ trẻ",
      [Demographic.YOUNG_MALE]: "Nam trẻ",
      [Demographic.CHILD_FEMALE]: "Bé gái",
      [Demographic.CHILD_MALE]: "Bé trai",
      [Demographic.MIDDLE_AGED_FEMALE]: "Phụ nữ trung niên",
      [Demographic.MIDDLE_AGED_MALE]: "Đàn ông trung niên",
      [Demographic.ELDERLY_FEMALE]: "Phụ nữ cao tuổi",
      [Demographic.ELDERLY_MALE]: "Đàn ông cao tuổi",
    }
  },
  th: {
    title: "AdGen",
    poweredBy: "ขับเคลื่อนโดย Gemini Nano & Veo",
    step1Title: "แหล่งที่มาของสินค้า",
    step1Desc: "อัปโหลดภาพสินค้าภาพนิ่ง เราจะจัดการส่วนที่เหลือให้",
    uploadPlaceholder: "คลิกเพื่ออัปโหลดสินค้า",
    supports: "รองรับ JPG, PNG",
    changeImage: "เปลี่ยนรูปภาพ",
    step2Title: "กลุ่มเป้าหมาย",
    step2Desc: "เลือกกลุ่มเป้าหมายของโฆษณาเพื่อปรับแต่งสไตล์",
    aspectRatioTitle: "อัตราส่วนวิดีโอ",
    aspectRatios: {
      landscape: "แนวนอน (16:9)",
      portrait: "แนวตั้ง (9:16)"
    },
    pipelineTitle: "ขั้นตอนการสร้าง",
    pipelineSteps: [
      "วิเคราะห์สินค้า & ลบพื้นหลัง",
      "สร้างสตอรี่บอร์ด 5 ฉาก (Gemini Flash)",
      "สังเคราะห์เฟรม Hi-Fi (Gemini Nano)",
      "เรนเดอร์ภาพเคลื่อนไหว 720p (Veo 3.1)"
    ],
    generateBtn: "สร้างโฆษณา 20 วินาที",
    generatingBtn: "กำลังสร้างโฆษณา...",
    finalTitle: "โฆษณาที่เสร็จสมบูรณ์",
    finalMeta: "ความยาวรวม: 20 วินาที • 720p HD • สร้างโดย Veo",
    timelineTitle: "ไทม์ไลน์การผลิต",
    scene: "ฉาก",
    downloadClip: "ดาวน์โหลดคลิป",
    downloadFull: "ดาวน์โหลดวิดีโอตัวเต็ม",
    merging: "กำลังรวม...",
    status: {
      pending: "รอดำเนินการ",
      generating_image: "กำลังสร้างภาพ",
      image_ready: "ภาพพร้อม",
      generating_video: "กำลังสร้างวิดีโอ",
      video_ready: "เสร็จสิ้น",
      error: "ผิดพลาด"
    },
    demographics: {
      [Demographic.YOUNG_FEMALE]: "หญิงสาว",
      [Demographic.YOUNG_MALE]: "ชายหนุ่ม",
      [Demographic.CHILD_FEMALE]: "เด็กหญิง",
      [Demographic.CHILD_MALE]: "เด็กชาย",
      [Demographic.MIDDLE_AGED_FEMALE]: "หญิงวัยกลางคน",
      [Demographic.MIDDLE_AGED_MALE]: "ชายวัยกลางคน",
      [Demographic.ELDERLY_FEMALE]: "หญิงสูงอายุ",
      [Demographic.ELDERLY_MALE]: "ชายสูงอายุ",
    }
  }
};