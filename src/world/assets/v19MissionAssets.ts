/**
 * V19.0 Authentic Visual Media Helper for all 45 GDĐP Missions
 * Directly exposes real synced GitHub maps & photography from `src/dauchandisan/`
 * without double-encoding or placeholder paths.
 */
import hueCitadelMapAuthentic from '../../dauchandisan/04 hoc lieu 45 nhiem vu/tram 3/Bản_đồ_Kinh_thành_Huế.jpg';
import daiNoiDetailMapAuthentic from '../../dauchandisan/04 hoc lieu 45 nhiem vu/tram 3/ban-do-dai-noi-hue-05.jpg';
import ngoMonAuthenticPhoto from '../../dauchandisan/04 hoc lieu 45 nhiem vu/tram 3/NGO MON HUE 4.jpg';
import dienThaiHoaAuthenticPhoto from '../../dauchandisan/04 hoc lieu 45 nhiem vu/tram 3/Net-dep-uy-nghi-va-quyen-luc-cua-Dien-Thai-Hoa.png';
import lauNguPhungAuthenticPhoto from '../../dauchandisan/04 hoc lieu 45 nhiem vu/tram 3/lau-ngu-phung-hue-4.jpg';
import { STATION_EDUCATIONAL_GALLERIES } from './dauChanAssetCatalog';

export const H03_M01_AUTHENTIC_MEDIA = {
  citadelMapUrl: hueCitadelMapAuthentic,
  daiNoiMapUrl: daiNoiDetailMapAuthentic,
  ringPhotos: {
    OUTER: {
      url: ngoMonAuthenticPhoto,
      title: 'Kinh thành Huế (Vòng ngoài cùng)',
      caption: 'Hệ thống tường thành, 10 cửa bộ và hào nước bao bọc toàn bộ kinh đô Huế.',
    },
    MIDDLE: {
      url: dienThaiHoaAuthenticPhoto,
      title: 'Hoàng thành Huế — Điện Thái Hòa (Vòng giữa)',
      caption: 'Trung tâm hành chính và lễ nghi triều đình Nguyễn với Cổng Ngọ Môn và Điện Thái Hòa.',
    },
    INNER: {
      url: lauNguPhungAuthenticPhoto,
      title: 'Tử Cấm Thành & Lầu Ngũ Phụng (Vòng trong cùng)',
      caption: 'Khu vực sinh hoạt riêng tư của Hoàng gia ở trung tâm sâu nhất của Đại Nội Huế.',
    },
  },
} as const;

export function getMissionReferencePhotos(stationId: string, missionIndex = 0) {
  const gallery = STATION_EDUCATIONAL_GALLERIES[stationId] || [];
  if (gallery.length === 0) return [];
  const start = (missionIndex * 2) % gallery.length;
  const picked = [];
  for (let i = 0; i < Math.min(3, gallery.length); i++) {
    picked.push(gallery[(start + i) % gallery.length]);
  }
  return picked;
}
