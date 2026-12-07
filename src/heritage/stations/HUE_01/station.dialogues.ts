/**
 * Phase 10 §12, §15, §23 & §26: Official Vietnamese Dialogues for Station 01 (HUE-01).
 *
 * - Main Guide: Nhà khảo cổ học (fictional educational guide — never given a real archaeologist's name).
 * - Uses exact opening, excavation, Robot DẤU, and completion reflection lines specified in Phase 10.
 * - Keeps dialogues concise and interactive (never dumps the whole station lesson in one wall of text).
 */

export interface Hue01DialogueStep {
  id: string;
  speaker: string;
  role: string;
  text: string;
  primaryActionLabel?: string;
  actionType?: 'NEXT' | 'ACCEPT_M01' | 'LAUNCH_MISSION' | 'OPEN_REFLECTION' | 'CLOSE';
  missionId?: 'H01_M01' | 'H01_M02' | 'H01_M03' | 'H01_M04' | 'H01_M05';
}

export const ARCHAEOLOGIST_WELCOME_DIALOGUE: readonly Hue01DialogueStep[] = [
  {
    id: 'arch_welcome_1',
    speaker: 'Nhà khảo cổ học',
    role: 'Hướng dẫn viên khảo cổ · Trạm 01',
    text: 'Chào em! Trước khi Huế trở thành vùng đất của những cung điện và công trình nổi tiếng, nơi đây đã có những cộng đồng cư dân sinh sống từ rất lâu.',
    primaryActionLabel: 'Tiếp tục lắng nghe',
    actionType: 'NEXT',
  },
  {
    id: 'arch_welcome_2',
    speaker: 'Nhà khảo cổ học',
    role: 'Hướng dẫn viên khảo cổ · Trạm 01',
    text: 'Những hiện vật còn lưu lại giống như các mảnh ghép của quá khứ. Em có muốn cùng tôi khám phá những bí mật mà chúng đang cất giữ không?',
    primaryActionLabel: 'Nhận nhiệm vụ đầu tiên (Khai quật bí mật)',
    actionType: 'ACCEPT_M01',
  },
];

export const ARCHAEOLOGIST_MISSION_INTROS: Record<
  'H01_M01' | 'H01_M02' | 'H01_M03' | 'H01_M04' | 'H01_M05',
  Hue01DialogueStep
> = {
  H01_M01: {
    id: 'arch_m01_intro',
    speaker: 'Nhà khảo cổ học',
    role: 'Khu vực B · Hố khai quật mô phỏng',
    text: 'Bên dưới những lớp đất này đang ẩn giấu các dấu tích của quá khứ. Hãy dùng chiếc chổi khảo cổ và cẩn thận làm lộ từng hiện vật.',
    primaryActionLabel: 'Bắt đầu: Vệt chổi dưới lòng đất',
    actionType: 'LAUNCH_MISSION',
    missionId: 'H01_M01',
  },
  H01_M02: {
    id: 'arch_m02_intro',
    speaker: 'Nhà khảo cổ học',
    role: 'Khu vực C · Khu kiểm kê hiện vật',
    text: 'Các hiện vật mô phỏng trong kho nghiên cứu đang bị xáo trộn. Em hãy dùng kính lúp đọc kỹ thông tin xuất xứ và xếp đúng 6 hiện vật về từng nhóm văn hóa nhé!',
    primaryActionLabel: 'Bắt đầu: Phòng giám định bí ẩn',
    actionType: 'LAUNCH_MISSION',
    missionId: 'H01_M02',
  },
  H01_M03: {
    id: 'arch_m03_intro',
    speaker: 'Nhà khảo cổ học',
    role: 'Khu vực D · Xưởng phục dựng',
    text: 'Trên bàn là 6 mảnh gốm của mô hình mộ chum văn hóa Sa Huỳnh. Hãy ghép và xoay đúng các mảnh để mở hồ sơ về Cồn Ràng và Cửa Thiềng.',
    primaryActionLabel: 'Bắt đầu: Những mảnh ghép của quá khứ',
    actionType: 'LAUNCH_MISSION',
    missionId: 'H01_M03',
  },
  H01_M04: {
    id: 'arch_m04_intro',
    speaker: 'Nhà khảo cổ học',
    role: 'Khu vực E · Không gian dòng thời gian',
    text: 'Ba bộ hồ sơ lịch sử vùng đất Huế cổ đang nằm rời rạc trên bàn cuộn giấy. Hãy sắp xếp trình tự tương đối và ghép đúng minh chứng tương ứng.',
    primaryActionLabel: 'Bắt đầu: Dòng chảy ký ức',
    actionType: 'LAUNCH_MISSION',
    missionId: 'H01_M04',
  },
  H01_M05: {
    id: 'arch_m05_intro',
    speaker: 'Nhà khảo cổ học',
    role: 'Khu vực F · Tháp Phú Diên & Album Chăm-pa',
    text: 'Trước mắt em là hình ảnh tái hiện Tháp Phú Diên. Cùng với album tư liệu về Liễu Cốc, Thành Lồi và Vân Trạch Hòa, hãy giải mã các dấu tích Chăm-pa tại Huế nhé!',
    primaryActionLabel: 'Bắt đầu: Những bí mật trên viên gạch cổ',
    actionType: 'LAUNCH_MISSION',
    missionId: 'H01_M05',
  },
};

export const ARCHAEOLOGIST_COMPLETION_DIALOGUE: readonly Hue01DialogueStep[] = [
  {
    id: 'arch_complete_1',
    speaker: 'Nhà khảo cổ học',
    role: 'Tổng kết Trạm 01 · Mật mã vùng đất cổ',
    text: 'Em đã tìm được những dấu tích quan trọng của vùng đất Huế, từ các công cụ lao động cổ đến những hiện vật và công trình mang dấu ấn Sa Huỳnh, Chăm-pa.',
    primaryActionLabel: 'Lắng nghe tiếp',
    actionType: 'NEXT',
  },
  {
    id: 'arch_complete_2',
    speaker: 'Nhà khảo cổ học',
    role: 'Tổng kết Trạm 01 · Mật mã vùng đất cổ',
    text: 'Những hiện vật ấy đã giúp chúng ta hiểu hơn về quá khứ. Nhiệm vụ tiếp theo của mỗi người là biết trân trọng và bảo vệ những giá trị còn được lưu giữ.',
    primaryActionLabel: 'Ghi chép phản tư & Nhận con dấu',
    actionType: 'OPEN_REFLECTION',
  },
];

export const ROBOT_DAU_STATION01_GREETING =
  'Quá khứ vẫn luôn để lại những dấu vết. Hãy cùng mình tìm kiếm các minh chứng và trở thành một nhà khảo cổ nhí nhé!';
