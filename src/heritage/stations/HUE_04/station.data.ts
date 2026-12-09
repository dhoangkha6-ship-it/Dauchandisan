import type { IsometricStationThemeSpec } from '../../shared/minigames/sharedGameTypes';

/**
 * Master Prompt V11.2 §14 — Complete 5-Mission Data Specification for Station 04:
 * HUE-04 — DẤU CHÂN NGƯỜI ĐI TRƯỚC (5 distinct GDĐP-grounded interactive activities).
 */
export const HUE04_STATION_SPEC: IsometricStationThemeSpec = {
  stationId: 'HUE-04',
  stationNumber: '04',
  stationTitle: 'Dấu chân người đi trước',
  stationSubtitle: 'Nhân vật lịch sử, phong trào yêu nước & tuổi trẻ Chủ tịch Hồ Chí Minh tại Huế',
  stampId: 'STAMP-HUE-04',
  stampName: 'NGƯỜI GÌN GIỮ KÝ ỨC',
  stampColors: { primary: '#8B3A2B', secondary: '#C98924', accent: '#F8CC65' },
  worldTheme: 'HISTORICAL_ARCHIVE',
  disclaimerBanner: 'Không gian trưng bày tư liệu lịch sử 2D theo Tài liệu GDĐP Huế.',
  npc: {
    id: 'npc_h04_minhtam',
    name: 'Nhà nghiên cứu Minh Tâm',
    role: 'Hướng dẫn viên Phòng trưng bày Lịch sử Huế',
    greeting:
      'Chào em đến với không gian “Dấu chân người đi trước”! Nơi đây lưu giữ ký ức về các nhân vật lịch sử, phong trào yêu nước và những năm tháng tuổi trẻ của Chủ tịch Hồ Chí Minh tại Huế.',
    x: 24,
    y: 84,
  },
  gradeRequiredMissions: {
    GRADE_6: ['H04_M01', 'H04_M05'],
    GRADE_7: ['H04_M01', 'H04_M02', 'H04_M05'],
    GRADE_8: ['H04_M01', 'H04_M02', 'H04_M03', 'H04_M04', 'H04_M05'],
  },
  missions: [
    {
      missionId: 'H04_M01',
      stationId: 'HUE-04',
      title: 'Khám phá phòng trưng bày lịch sử Huế',
      subtitle: 'Quan sát 3 tủ tư liệu tiêu biểu và ghép đúng sự kiện – địa danh',
      zoneId: 'ZONE_H04_GALLERY',
      zoneLabel: 'Phòng trưng bày tư liệu',
      zonePos: { x: 34, y: 54 },
      gameType: 'HOTSPOT_MATCH',
      gradeLevels: ['GRADE_6', 'GRADE_7', 'GRADE_8'],
      requiredGrades: ['GRADE_6', 'GRADE_7', 'GRADE_8'],
      sourceRef: 'GDĐP Thừa Thiên Huế Lớp 8, Chủ đề Lịch sử (tr. 5–24)',
      printedPage: '5–24',
      pdfPage: '8–27',
      contentVersion: 'v11.2',
      reviewStatus: 'approved',
      learningObjectives: [
        'Nhận diện các địa danh lịch sử tiêu biểu gắn với truyền thống yêu nước tại Huế.',
        'Kết nối chính xác hiện vật, địa danh với bối cảnh lịch sử.',
      ],
      npcIntro:
        'Hãy mở từng tủ tư liệu trong phòng trưng bày để tìm manh mối về Trường Quốc Học, làng Dương Nỗ và dấu ấn lịch sử trên đất Huế!',
      staticHints: [
        'Mở đủ 3 điểm tư liệu trước khi ghép cặp để nắm chắc dữ kiện.',
        'Làng Dương Nỗ là nơi gắn bó tuổi thơ của Nguyễn Sinh Cung (Nguyễn Tất Thành).',
      ],
      hotspots: [
        {
          id: 'hs_duong_no',
          label: 'Tủ 1 · Làng Dương Nỗ',
          tag: 'Di tích lưu niệm',
          summary: 'Gắn bó tuổi thơ Nguyễn Sinh Cung (1898–1900)',
          detail:
            'Ngôi nhà tranh và đình làng Dương Nỗ (phường Dương Nỗ, TP. Huế) lưu giữ kỷ niệm tuổi thơ những năm 1898–1900 của Nguyễn Sinh Cung cùng cha và anh trai.',
        },
        {
          id: 'hs_quoc_hoc',
          label: 'Tủ 2 · Trường Quốc Học Huế',
          tag: 'Di tích giáo dục',
          summary: 'Thành lập năm 1896 bên bờ Nam sông Hương',
          detail:
            'Ngôi trường bên bờ Nam sông Hương thành lập năm 1896 — nơi Nguyễn Tất Thành từng theo học, tiếp thu tri thức mới và nuôi dưỡng chí hướng cứu nước.',
        },
        {
          id: 'hs_phong_trao',
          label: 'Tủ 3 · Ký ức phong trào yêu nước',
          tag: 'Sử liệu Huế',
          summary: 'Từ Kinh biến 1885 đến Cách mạng tháng Tám 1945',
          detail:
            'Từ sự kiện Kinh thành Huế năm 1885 đến phong trào chống thuế Trung Kì (1908) và Cách mạng tháng Tám (1945), nhân dân Huế luôn bền bỉ đấu tranh giành độc lập.',
        },
      ],
      matchPairs: [
        {
          id: 'mp_dn',
          left: 'Làng Dương Nỗ',
          right: 'Lưu giữ kỷ niệm tuổi thơ của Nguyễn Sinh Cung (1898–1900)',
          hint: 'Xem lại thông tin tại Tủ 1 · Làng Dương Nỗ.',
        },
        {
          id: 'mp_qh',
          left: 'Trường Quốc Học Huế',
          right: 'Ngôi trường bên sông Hương nơi Nguyễn Tất Thành từng theo học',
          hint: 'Xem lại thông tin tại Tủ 2 · Trường Quốc Học Huế.',
        },
        {
          id: 'mp_pt',
          left: 'Phong trào chống thuế 1908',
          right: 'Cuộc đấu tranh tiêu biểu của nhân dân Thừa Thiên Huế đầu thế kỷ XX',
          hint: 'Xem lại thông tin tại Tủ 3 · Ký ức phong trào yêu nước.',
        },
      ],
    },
    {
      missionId: 'H04_M02',
      stationId: 'HUE-04',
      title: 'Hồ sơ ký ức — Nhân vật lịch sử trên đất Huế',
      subtitle: 'Phân loại tư liệu về các nhân vật và địa danh lịch sử đúng nhóm',
      zoneId: 'ZONE_H04_PROFILES',
      zoneLabel: 'Bàn hồ sơ nhân vật',
      zonePos: { x: 52, y: 58 },
      gameType: 'CATEGORY_SORT',
      gradeLevels: ['GRADE_7', 'GRADE_8'],
      requiredGrades: ['GRADE_7', 'GRADE_8'],
      sourceRef: 'GDĐP Thừa Thiên Huế Lớp 8, Chủ đề Nhân vật & Sử liệu Huế',
      printedPage: '10–18',
      pdfPage: '13–21',
      contentVersion: 'v11.2',
      reviewStatus: 'approved',
      learningObjectives: [
        'Phân biệt đóng góp của các nhân vật lịch sử và di tích lưu niệm tại Huế.',
      ],
      npcIntro:
        'Các thẻ hồ sơ đang bị trộn lẫn giữa nhóm Nhân vật yêu nước – Cách mạng và nhóm Địa danh – Di tích lịch sử Huế. Em hãy phân loại chính xác nhé!',
      staticHints: [
        'Phan Bội Châu và Nguyễn Tất Thành thuộc nhóm Nhân vật lịch sử.',
        'Nhà lưu niệm 112 Mai Thúc Loan và Trường Quốc Học gắn với nhóm Di tích – Địa danh.',
      ],
      sortGroups: [
        { id: 'cat_figures', title: 'Nhân vật lịch sử tiêu biểu', accentColor: '#8B3A2B' },
        { id: 'cat_sites', title: 'Di tích & Địa danh lịch sử', accentColor: '#28584C' },
      ],
      sortItems: [
        {
          id: 'si_pbc',
          label: 'Phan Bội Châu',
          description: 'Nhà yêu nước với những năm tháng sống tại Bến Ngự, Huế',
          correctGroupId: 'cat_figures',
          hint: 'Đây là một nhà yêu nước nổi tiếng đầu thế kỷ XX.',
        },
        {
          id: 'si_ntt',
          label: 'Nguyễn Tất Thành',
          description: '10 năm tuổi thơ và niên thiếu sống, học tập tại Huế',
          correctGroupId: 'cat_figures',
          hint: 'Người thanh niên giàu lòng yêu nước từng học tại Trường Quốc Học.',
        },
        {
          id: 'si_mtl',
          label: 'Nhà lưu niệm 112 Mai Thúc Loan',
          description: 'Nơi gia đình cụ Nguyễn Sinh Sắc từng sinh sống trong Kinh thành',
          correctGroupId: 'cat_sites',
          hint: 'Đây là một di tích lưu niệm cụ thể ở trung tâm Huế.',
        },
        {
          id: 'si_qh_site',
          label: 'Khu di tích Trường Quốc Học Huế',
          description: 'Ngôi trường lịch sử bên bờ Nam sông Hương',
          correctGroupId: 'cat_sites',
          hint: 'Đây là địa danh – di tích giáo dục nổi tiếng.',
        },
      ],
    },
    {
      missionId: 'H04_M03',
      stationId: 'HUE-04',
      title: 'Bản đồ dấu chân tuổi trẻ Nguyễn Tất Thành tại Huế',
      subtitle: 'Khám phá 3 điểm di tích lưu niệm và ghép đúng dấu mốc lịch sử',
      zoneId: 'ZONE_H04_FOOTPRINTS',
      zoneLabel: 'Bản đồ dấu chân lịch sử',
      zonePos: { x: 68, y: 48 },
      gameType: 'HOTSPOT_MATCH',
      gradeLevels: ['GRADE_8'],
      requiredGrades: ['GRADE_8'],
      sourceRef: 'GDĐP Thừa Thiên Huế Lớp 8 — Di tích lưu niệm Chủ tịch Hồ Chí Minh tại Huế',
      printedPage: '14–20',
      pdfPage: '17–23',
      contentVersion: 'v11.2',
      reviewStatus: 'approved',
      learningObjectives: [
        'Xác định được các địa điểm quan trọng trong 10 năm Nguyễn Tất Thành sống và học tập tại Huế.',
      ],
      npcIntro:
        'Trên bản đồ di tích lưu niệm tại Huế, hãy lần theo ba dấu chân quan trọng để hiểu vì sao Huế là nơi hun đúc ý chí cứu nước của người thanh niên Nguyễn Tất Thành.',
      staticHints: [
        'Mở đủ 3 điểm di tích trên bản đồ rồi ghép với ý nghĩa lịch sử tương ứng.',
      ],
      hotspots: [
        {
          id: 'hs_112_mtl',
          label: '112 Mai Thúc Loan',
          tag: '1895–1901',
          summary: 'Nơi ở đầu tiên trong Kinh thành Huế',
          detail: 'Ngôi nhà nhỏ trong Kinh thành Huế nơi gia đình Nguyễn Sinh Sắc sinh sống từ năm 1895 đến 1901.',
        },
        {
          id: 'hs_dn_home',
          label: 'Nhà lưu niệm Dương Nỗ',
          tag: '1898–1900',
          summary: 'Nơi bắt đầu học chữ Hán với cha',
          detail: 'Nơi Nguyễn Sinh Cung theo học chữ Hán đầu tiên với cha và lắng nghe đời sống mộc mạc của người nông dân xứ Huế.',
        },
        {
          id: 'hs_qh_1908',
          label: 'Trường Quốc Học (1908)',
          tag: '1908',
          summary: 'Chứng kiến phong trào chống thuế',
          detail: 'Tại đây, Nguyễn Tất Thành chứng kiến phong trào chống thuế của nông dân Thừa Thiên Huế, thôi thúc quyết tâm tìm con đường cứu nước mới.',
        },
      ],
      matchPairs: [
        {
          id: 'mp_112',
          left: 'Nhà 112 Mai Thúc Loan',
          right: 'Nơi ở đầu tiên của gia đình Nguyễn Sinh Sắc khi vào Huế (1895)',
          hint: 'Gắn với giai đoạn 1895–1901 trong Kinh thành.',
        },
        {
          id: 'mp_dn2',
          left: 'Đình & Nhà lưu niệm Dương Nỗ',
          right: 'Nơi Nguyễn Sinh Cung bắt đầu học chữ Hán và gắn bó tuổi thơ',
          hint: 'Gắn với giai đoạn 1898–1900 ở làng Dương Nỗ.',
        },
        {
          id: 'mp_qh2',
          left: 'Sự kiện năm 1908 tại Huế',
          right: 'Chứng kiến phong trào chống thuế, hun đúc ý chí ra đi tìm đường cứu nước',
          hint: 'Gắn với thời gian học tập tại Trường Quốc Học Huế.',
        },
      ],
    },
    {
      missionId: 'H04_M04',
      stationId: 'HUE-04',
      title: 'Phục dựng dòng thời gian lịch sử Huế (1885–1945)',
      subtitle: 'Sắp xếp đúng trình tự các dấu mốc yêu nước trên đất Huế',
      zoneId: 'ZONE_H04_TIMELINE',
      zoneLabel: 'Trục thời gian 1885–1945',
      zonePos: { x: 80, y: 60 },
      gameType: 'SEQUENCE_TIMELINE',
      gradeLevels: ['GRADE_8'],
      requiredGrades: ['GRADE_8'],
      sourceRef: 'GDĐP Thừa Thiên Huế Lớp 8 — Phong trào yêu nước & Cách mạng tại Huế',
      printedPage: '5–24',
      pdfPage: '8–27',
      contentVersion: 'v11.2',
      reviewStatus: 'approved',
      learningObjectives: [
        'Trình bày đúng trình tự các sự kiện lịch sử lớn tại Huế từ cuối thế kỷ XIX đến năm 1945.',
      ],
      npcIntro:
        'Các mốc sự kiện lịch sử từ 1885 đến 1945 bị xáo trộn trên trục thời gian. Em hãy sắp xếp lại đúng thứ tự từ sớm nhất đến muộn nhất nhé!',
      staticHints: [
        'Bắt đầu bằng sự kiện Kinh thành Huế năm 1885 và kết thúc bằng Cách mạng tháng Tám năm 1945.',
      ],
      sequenceSteps: [
        {
          id: 'seq_1885',
          orderIndex: 1,
          label: 'Sự kiện Kinh thành Huế & Cần Vương',
          eraOrZone: 'Năm 1885',
          description: 'Khởi đầu phong trào Cần Vương chống thực dân Pháp.',
          color: '#8B3A2B',
        },
        {
          id: 'seq_1896',
          orderIndex: 2,
          label: 'Thành lập Trường Quốc Học Huế',
          eraOrZone: 'Năm 1896',
          description: 'Ngôi trường hiện đại bên bờ Nam sông Hương.',
          color: '#194C42',
        },
        {
          id: 'seq_1908',
          orderIndex: 3,
          label: 'Phong trào chống thuế Trung Kì',
          eraOrZone: 'Năm 1908',
          description: 'Cuộc đấu tranh sôi nổi của nhân dân Thừa Thiên Huế.',
          color: '#B97714',
        },
        {
          id: 'seq_1945',
          orderIndex: 4,
          label: 'Cách mạng tháng Tám thắng lợi',
          eraOrZone: 'Tháng 8/1945',
          description: 'Nhân dân Thừa Thiên Huế giành chính quyền về tay nhân dân.',
          color: '#1E5D4B',
        },
      ],
    },
    {
      missionId: 'H04_M05',
      stationId: 'HUE-04',
      title: 'Gìn giữ ký ức & Trách nhiệm thế hệ trẻ',
      subtitle: 'Xử lý 2 tình huống bảo tồn di tích lịch sử và viết cam kết hành động',
      zoneId: 'ZONE_H04_STEWARDSHIP',
      zoneLabel: 'Góc gìn giữ ký ức',
      zonePos: { x: 44, y: 72 },
      gameType: 'SCENARIO_DECISION',
      gradeLevels: ['GRADE_6', 'GRADE_7', 'GRADE_8'],
      requiredGrades: ['GRADE_6', 'GRADE_7', 'GRADE_8'],
      sourceRef: 'GDĐP Thừa Thiên Huế Lớp 6, 7, 8 — Bảo tồn di tích lịch sử địa phương',
      printedPage: '22–24',
      pdfPage: '25–27',
      contentVersion: 'v11.2',
      reviewStatus: 'approved',
      learningObjectives: [
        'Vận dụng thái độ ứng xử văn minh khi tham quan di tích lưu niệm lịch sử.',
        'Đề xuất hành động thiết thực để lan tỏa giá trị lịch sử quê hương.',
      ],
      npcIntro:
        'Lịch sử chỉ thực sự sống mãi khi thế hệ trẻ biết trân trọng và gìn giữ. Hãy chọn cách ứng xử đúng đắn trong hai tình huống sau và viết đề xuất nhỏ của em!',
      staticHints: [
        'Luôn tôn trọng không gian di tích, kiểm chứng thông tin từ nguồn chính thống.',
      ],
      scenarios: [
        {
          id: 'sc_h04_1',
          title: 'Ứng xử tại Nhà lưu niệm Dương Nỗ',
          situation:
            'Khi tham quan Nhà lưu niệm Chủ tịch Hồ Chí Minh tại Dương Nỗ cùng lớp, một bạn định chạm tay vào hiện vật trưng bày để chụp ảnh.',
          options: [
            {
              id: 'a',
              label: 'Nhẹ nhàng nhắc bạn giữ khoảng cách, không chạm vào hiện vật và nghe thuyết minh',
              isRecommended: true,
              feedback: 'Chính xác! Tôn trọng nội quy bảo tồn giúp giữ gìn hiện vật nguyên vẹn cho các thế hệ sau.',
            },
            {
              id: 'b',
              label: 'Cổ vũ bạn chạm thử vì chỉ một lần không sao',
              isRecommended: false,
              feedback: 'Chạm tay làm hao mòn hiện vật lịch sử quý giá.',
            },
          ],
        },
        {
          id: 'sc_h04_2',
          title: 'Giới thiệu nhân vật lịch sử Huế',
          situation: 'Em muốn giới thiệu về một nhân vật lịch sử xứ Huế trong buổi sinh hoạt lớp tuần tới.',
          options: [
            {
              id: 'a',
              label: 'Tra cứu Tài liệu GDĐP Huế, trích dẫn đúng sự kiện và chọn ảnh di tích thực tế minh họa',
              isRecommended: true,
              feedback: 'Tuyệt vời! Giới thiệu lịch sử từ nguồn tin cậy thể hiện tinh thần học tập nghiêm túc.',
            },
            {
              id: 'b',
              label: 'Tự thêm chi tiết hư cấu cho hấp dẫn hơn mà không cần kiểm chứng',
              isRecommended: false,
              feedback: 'Kiến thức lịch sử cần chính xác, không pha trộn chi tiết chưa kiểm chứng.',
            },
          ],
        },
      ],
    },
  ],
};