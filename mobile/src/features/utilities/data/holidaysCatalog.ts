import type { ImageSourcePropType } from 'react-native';
import type { IsoDate } from '../../../shared/types/domain';
import { canChiYear } from '../../../shared/utils/canChi';
import { diffDays, parseIso, toIso, weekdayMon0, weekdayName } from '../../../shared/utils/date';
import { lunarToSolarIso } from '../../../shared/utils/lunarCalc';

export type HolidayCategory = 'TRADITION' | 'NATIONAL' | 'FAMILY' | 'INTERNATIONAL';

export interface HolidayImage {
  local?: ImageSourcePropType;
  uri?: string;
  caption: string;
  credit: string;
}

export const HOLIDAY_IMAGE_HEADERS = {
  'User-Agent': 'FamoraApp/1.0 (https://famora.vn)',
};

export function holidayImageSource(img: HolidayImage): ImageSourcePropType {
  if (img.local) return img.local;
  return { uri: img.uri ?? '', headers: HOLIDAY_IMAGE_HEADERS };
}

export interface HolidayTimelineItem {
  era: string;
  title: string;
  detail: string;
}

export interface HolidayInfo {
  /** Matches backend HolidayItem.name when present. */
  key: string;
  title: string;
  lunar: boolean;
  publicHoliday: boolean;
  /** Fixed solar month/day or lunar month/day for client-side explore & countdown. */
  month: number;
  day: number;
  category: HolidayCategory;
  summary: string;
  description: string;
  images: HolidayImage[];
  timeline: HolidayTimelineItem[];
  ritualId?: string;
}

export const HOLIDAY_CATEGORY_LABELS: Record<HolidayCategory, string> = {
  TRADITION: 'Truyền thống & Tâm linh',
  NATIONAL: 'Ngày lễ Quốc gia',
  FAMILY: 'Gia đình & Tri ân',
  INTERNATIONAL: 'Quốc tế & Văn hóa',
};

export const HOLIDAYS_CATALOG: HolidayInfo[] = [
  {
    key: 'Tết Dương lịch',
    title: 'Tết Dương lịch (01/01)',
    lunar: false,
    publicHoliday: true,
    month: 1,
    day: 1,
    category: 'INTERNATIONAL',
    summary: 'Ngày đầu tiên của năm mới theo lịch Gregorian — khởi đầu kế hoạch mới cho gia đình.',
    description:
      'Tết Dương lịch (01/01) là ngày nghỉ lễ chính thức tại Việt Nam và hầu hết các quốc gia trên thế giới. Đây là dịp các gia đình nghỉ ngơi, gặp gỡ đầu năm và đặt ra những mục tiêu mới.',
    images: [
      {
        local: require('../../../assets/holidays/tet-duong-lich.jpg'),
        caption: 'Pháo hoa chào năm mới Dương lịch bên bờ sông rực rỡ',
        credit: 'Famora Editorial Illustration',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/45/Newyears_fireworks_at_Round_Quarter_of_YHPV_18-02-2026_E1.jpg/960px-Newyears_fireworks_at_Round_Quarter_of_YHPV_18-02-2026_E1.jpg',
        caption: 'Pháo hoa rực rỡ đón thời khắc đầu năm mới',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7b/Hanoi%2C_Vietnam%2C_Sunset_at_Hoan_Kiem_Lake.jpg/960px-Hanoi%2C_Vietnam%2C_Sunset_at_Hoan_Kiem_Lake.jpg',
        caption: 'Hoàng hôn đầu năm bên Hồ Hoàn Kiếm',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/1/1c/Hoan_Kiem.jpg',
        caption: 'Tháp Rùa cổ kính ngày đầu xuân',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
    ],
    timeline: [
      { era: '31/12 tối', title: 'Đếm ngược chào năm mới', detail: 'Các gia đình cùng đón thời khắc 0 giờ ngày 1 tháng 1.' },
      { era: '01/01', title: 'Ngày nghỉ lễ đầu năm', detail: 'Du xuân, thăm hỏi người thân hoặc sum họp bữa cơm đầu năm.' },
    ],
  },
  {
    key: 'Lễ Tình nhân',
    title: 'Lễ Tình nhân (14/02)',
    lunar: false,
    publicHoliday: false,
    month: 2,
    day: 14,
    category: 'INTERNATIONAL',
    summary: 'Ngày tôn vinh tình yêu thương và sự gắn kết giữa các cặp đôi, vợ chồng.',
    description:
      'Ngày Valentine (14/02) là dịp bày tỏ tình cảm qua những bó hoa hồng đỏ, thiệp chúc và bữa tối ấm áp bên người thương, hâm nóng tình cảm vợ chồng trong gia đình.',
    images: [
      {
        local: require('../../../assets/holidays/valentine.jpg'),
        caption: 'Hoa hồng nhung, sô-cô-la và ánh nến ấm áp ngày 14/02',
        credit: 'Famora Editorial Illustration',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/b/b9/Red_Rose_gift.jpg',
        caption: 'Hoa hồng đỏ — biểu tượng ngày Lễ Tình nhân',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://live.staticflickr.com/3372/3278528540_ba4e43b8e9_b.jpg',
        caption: 'Sắc hồng thắm trao gửi yêu thương',
        credit: 'Flickr · CC BY',
      },
      {
        uri: 'https://live.staticflickr.com/5208/5364061519_c4a0105577_b.jpg',
        caption: 'Quà tặng và hoa chúc mừng ngày 14/2',
        credit: 'Flickr · CC BY',
      },
    ],
    timeline: [
      { era: 'Thế kỷ V', title: 'Nguồn gốc ngày Thánh Valentine', detail: 'Kỷ niệm vị linh mục bảo vệ tình yêu và hôn nhân.' },
      { era: 'Hiện đại', title: 'Ngày trao gửi yêu thương', detail: 'Dịp tặng hoa, sô-cô-la và dành thời gian riêng cho người bạn đời.' },
    ],
  },
  {
    key: 'Ngày Thầy thuốc Việt Nam',
    title: 'Ngày Thầy thuốc Việt Nam (27/02)',
    lunar: false,
    publicHoliday: false,
    month: 2,
    day: 27,
    category: 'NATIONAL',
    summary: 'Tri ân đội ngũ y bác sĩ và nhân viên y tế hết lòng chăm sóc sức khỏe nhân dân.',
    description:
      'Ngày 27/2/1955, Chủ tịch Hồ Chí Minh gửi thư cho Hội nghị cán bộ ngành Y tế với lời dạy “Lương y phải như từ mẫu”. Hằng năm, đây là dịp tôn vinh và cảm ơn các y bác sĩ.',
    images: [
      {
        uri: 'https://live.staticflickr.com/5531/10668611286_b7411f6879.jpg',
        caption: 'Ống nghe y khoa — biểu tượng nghề thầy thuốc',
        credit: 'Flickr · CC BY',
      },
      {
        uri: 'https://live.staticflickr.com/2763/4298993568_1e76545b3b_b.jpg',
        caption: 'Bàn tay tận tâm chăm sóc người bệnh',
        credit: 'Flickr · CC BY-SA',
      },
      {
        uri: 'https://live.staticflickr.com/3856/14260114249_1ebdbe94dd_b.jpg',
        caption: 'Trang thiết bị và công tác khám chữa bệnh',
        credit: 'Flickr · CC BY',
      },
      {
        uri: 'https://live.staticflickr.com/3570/3786098177_8836fc1d53_b.jpg',
        caption: 'Truyền thống tận tụy của ngành y',
        credit: 'Flickr · CC BY',
      },
    ],
    timeline: [
      { era: '27/02/1955', title: 'Thư Bác Hồ gửi ngành Y tế', detail: 'Khẳng định sứ mệnh cao quý “Lương y phải như từ mẫu”.' },
      { era: '06/02/1985', title: 'Chính thức là Ngày Thầy thuốc VN', detail: 'Hội đồng Bộ trưởng quyết định lấy 27/2 hằng năm làm ngày kỷ niệm.' },
    ],
  },
  {
    key: 'Quốc tế Phụ nữ',
    title: 'Ngày Quốc tế Phụ nữ (08/03)',
    lunar: false,
    publicHoliday: false,
    month: 3,
    day: 8,
    category: 'INTERNATIONAL',
    summary: 'Tôn vinh bà, mẹ, vợ và chị em phụ nữ — những người giữ lửa yêu thương.',
    description:
      'Ngày 8/3 là dịp đặc biệt để cả gia đình gửi những bó hoa tươi, lời chúc chân thành và chia sẻ việc nhà nhằm tri ân công lao của phụ nữ.',
    images: [
      {
        local: require('../../../assets/holidays/phu-nu-8-3.jpg'),
        caption: 'Bó hoa tươi và món quà yêu thương tặng mẹ ngày 08/03',
        credit: 'Famora Editorial Illustration',
      },
      {
        uri: 'https://live.staticflickr.com/5320/7099106625_3a903e2ed6_b.jpg',
        caption: 'Bó hoa hồng phấn dành tặng mẹ và người thương',
        credit: 'Flickr · CC BY',
      },
      {
        uri: 'https://live.staticflickr.com/8120/8700797881_884f9a21f0.jpg',
        caption: 'Lời chúc bình an, hạnh phúc gửi phái đẹp',
        credit: 'Flickr · CC BY',
      },
      {
        uri: 'https://live.staticflickr.com/65535/40713705043_4707770d9e_b.jpg',
        caption: 'Bó hoa hồng dịu dàng tôn vinh phụ nữ',
        credit: 'Flickr · CC BY',
      },
    ],
    timeline: [
      { era: 'Năm 1910', title: 'Hội nghị Phụ nữ Quốc tế', detail: 'Đề xuất chọn một ngày tôn vinh quyền bình đẳng và đóng góp của phụ nữ.' },
      { era: 'Năm 1977', title: 'Liên Hợp Quốc công nhận 8/3', detail: 'Trở thành Ngày Quốc tế Phụ nữ trên toàn cầu.' },
    ],
  },
  {
    key: 'Ngày thành lập Đoàn',
    title: 'Ngày thành lập Đoàn TNCS HCM (26/03)',
    lunar: false,
    publicHoliday: false,
    month: 3,
    day: 26,
    category: 'NATIONAL',
    summary: 'Kỷ niệm ngày truyền thống tuổi trẻ Việt Nam xung kích, tình nguyện.',
    description:
      'Ngày 26/3/1931 đánh dấu sự ra đời của Đoàn Thanh niên Cộng sản Hồ Chí Minh. Tháng 3 hằng năm cũng là Tháng Thanh niên với nhiều hoạt động ý nghĩa.',
    images: [
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/24/Trung_%C6%B0%C6%A1ng_%C4%90o%C3%A0n_Thanh_ni%C3%AAn_C%E1%BB%99ng_s%E1%BA%A3n_H%E1%BB%93_Ch%C3%AD_Minh,_62_B%C3%A0_Tri%E1%BB%87u,_H%C3%A0_N%E1%BB%99i_002.JPG/960px-Trung_%C6%B0%C6%A1ng_%C4%90o%C3%A0n_Thanh_ni%C3%AAn_C%E1%BB%99ng_s%E1%BA%A3n_H%E1%BB%93_Ch%C3%AD_Minh,_62_B%C3%A0_Tri%E1%BB%87u,_H%C3%A0_N%E1%BB%99i_002.JPG',
        caption: 'Trụ sở Trung ương Đoàn TNCS Hồ Chí Minh tại Hà Nội',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://live.staticflickr.com/1208/1084991638_1d91d9ce74_m.jpg',
        caption: 'Khí thế tuổi trẻ Việt Nam xung kích tình nguyện',
        credit: 'Flickr · CC BY',
      },
      {
        uri: 'https://live.staticflickr.com/8023/7380607202_2b01db429b_b.jpg',
        caption: 'Lá cờ đỏ sao vàng tung bay trong Tháng Thanh niên',
        credit: 'Flickr · CC BY',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/1/1c/Hoan_Kiem.jpg',
        caption: 'Thủ đô Hà Nội — nơi hội tụ các phong trào thanh niên',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
    ],
    timeline: [
      { era: '26/03/1931', title: 'Thành lập Đoàn', detail: 'Hội nghị Trung ương Đảng lần thứ 2 quyết định thành lập tổ chức Đoàn.' },
      { era: 'Hằng năm', title: 'Tháng Thanh niên', detail: 'Nhiều hoạt động thiện nguyện, giáo dục truyền thống cho thế hệ trẻ.' },
    ],
  },
  {
    key: 'Ngày Giải phóng miền Nam',
    title: 'Ngày Giải phóng miền Nam (30/04)',
    lunar: false,
    publicHoliday: true,
    month: 4,
    day: 30,
    category: 'NATIONAL',
    summary: 'Kỷ niệm ngày thống nhất đất nước 30/4/1975 — hòa bình và toàn vẹn non sông.',
    description:
      'Ngày 30/4/1975 đánh dấu chiến dịch Hồ Chí Minh toàn thắng, non sông thu về một mối. Hằng năm đây là dịp lễ lớn của cả nước để tri ân các thế hệ cha anh và tận hưởng kỳ nghỉ cùng gia đình.',
    images: [
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d0/Dinh_%C4%90%E1%BB%99c_L%E1%BA%ADp_v%C3%A0o_n%C4%83m_2024.jpg/960px-Dinh_%C4%90%E1%BB%99c_L%E1%BA%ADp_v%C3%A0o_n%C4%83m_2024.jpg',
        caption: 'Dinh Độc Lập — biểu tượng ngày thống nhất đất nước 30/4',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7d/20190923_Independence_Palace-10.jpg/960px-20190923_Independence_Palace-10.jpg',
        caption: 'Di tích lịch sử quốc gia đặc biệt tại TP.HCM',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/58/Dinh_%C4%90%E1%BB%99c_L%E1%BA%ADp_2019.jpg/960px-Dinh_%C4%90%E1%BB%99c_L%E1%BA%ADp_2019.jpg',
        caption: 'Toàn cảnh Dinh Độc Lập nhìn từ khuôn viên',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d9/Dinh_%C4%90%E1%BB%99c_L%E1%BA%ADp_5.jpg/960px-Dinh_%C4%90%E1%BB%99c_L%E1%BA%ADp_5.jpg',
        caption: 'Kiến trúc lịch sử Hội trường Thống Nhất',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
    ],
    timeline: [
      { era: '30/04/1975', title: 'Thống nhất đất nước', detail: 'Chấm dứt chiến tranh, mở ra kỷ nguyên hòa bình và thống nhất.' },
      { era: 'Hằng năm', title: 'Ngày nghỉ lễ toàn quốc (30/4 – 1/5)', detail: 'Kỳ nghỉ lễ dài ngày để các gia đình sum họp hoặc du lịch.' },
    ],
  },
  {
    key: 'Quốc tế Lao động',
    title: 'Ngày Quốc tế Lao động (01/05)',
    lunar: false,
    publicHoliday: true,
    month: 5,
    day: 1,
    category: 'INTERNATIONAL',
    summary: 'Ngày hội của người lao động toàn cầu — nghỉ lễ cùng 30/4.',
    description:
      'Ngày 01/05 tôn vinh đóng góp của người lao động trong mọi lĩnh vực. Tại Việt Nam, dịp nghỉ lễ kép 30/4 – 1/5 là thời gian quý báu để cả nhà nghỉ ngơi và sum họp.',
    images: [
      {
        uri: 'https://live.staticflickr.com/4013/4699742812_9cf18da357_b.jpg',
        caption: 'Người lao động Việt Nam hăng say trên đồng ruộng',
        credit: 'Flickr · CC BY',
      },
      {
        uri: 'https://live.staticflickr.com/4008/4705991971_eb54009c44_b.jpg',
        caption: 'Nụ cười lao động bình dị',
        credit: 'Flickr · CC BY',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d0/Dinh_%C4%90%E1%BB%99c_L%E1%BA%ADp_v%C3%A0o_n%C4%83m_2024.jpg/960px-Dinh_%C4%90%E1%BB%99c_L%E1%BA%ADp_v%C3%A0o_n%C4%83m_2024.jpg',
        caption: 'Không khí kỳ nghỉ lễ 30/4 – 1/5',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://live.staticflickr.com/8258/8695255252_8818cdee62_b.jpg',
        caption: 'Thành quả lao động trên khắp mọi miền',
        credit: 'Flickr · CC BY',
      },
    ],
    timeline: [
      { era: '01/05/1886', title: 'Phong trào công nhân Chicago', detail: 'Đấu tranh cho ngày làm việc 8 giờ.' },
      { era: 'Tại Việt Nam', title: 'Ngày nghỉ lễ chính thức', detail: 'Người lao động được nghỉ hưởng nguyên lương theo Luật Lao động.' },
    ],
  },
  {
    key: 'Ngày sinh Chủ tịch Hồ Chí Minh',
    title: 'Ngày sinh Chủ tịch Hồ Chí Minh (19/05)',
    lunar: false,
    publicHoliday: false,
    month: 5,
    day: 19,
    category: 'NATIONAL',
    summary: 'Kỷ niệm ngày sinh vị lãnh tụ kính yêu của dân tộc Việt Nam.',
    description:
      'Ngày 19/5/1890 là ngày sinh Chủ tịch Hồ Chí Minh tại làng Sen, Kim Liên, Nam Đàn, Nghệ An. Tháng 5 mùa sen nở, người dân cả nước thành kính tưởng nhớ công lao của Người.',
    images: [
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/82/Kim_Lien_Monuments_Park.JPG/960px-Kim_Lien_Monuments_Park.JPG',
        caption: 'Khu di tích Kim Liên (Nam Đàn, Nghệ An) — quê hương Bác Hồ',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5a/Ho_Chi_Minh's_Stilt_House,_Hanoi_(2)_(24622695398).jpg/960px-Ho_Chi_Minh's_Stilt_House,_Hanoi_(2)_(24622695398).jpg",
        caption: 'Nhà sàn Bác Hồ giản dị giữa vườn cây xanh mát',
        credit: 'Wikimedia Commons · CC BY',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c2/Lotus_flower_from_the_Mekong_Delta%2C_Vietnam.jpg/960px-Lotus_flower_from_the_Mekong_Delta%2C_Vietnam.jpg',
        caption: 'Hoa sen hồng tháng Năm nhớ Bác',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/64/Hanoi_Vietnam_Mausoleum-of-Ho-Chi-Minh-02.jpg/960px-Hanoi_Vietnam_Mausoleum-of-Ho-Chi-Minh-02.jpg',
        caption: 'Dòng người thành kính vào Lăng viếng Bác ngày 19/5',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
    ],
    timeline: [
      { era: '19/05/1890', title: 'Sinh tại Kim Liên, Nghệ An', detail: 'Khởi đầu cuộc đời cống hiến trọn vẹn cho độc lập dân tộc.' },
      { era: 'Hằng năm', title: 'Tháng Năm nhớ Bác', detail: 'Các gia đình và đoàn thể tổ chức viếng Lăng, báo công dâng Bác.' },
    ],
  },
  {
    key: 'Quốc tế Thiếu nhi',
    title: 'Ngày Quốc tế Thiếu nhi (01/06)',
    lunar: false,
    publicHoliday: false,
    month: 6,
    day: 1,
    category: 'FAMILY',
    summary: 'Tết của các em nhỏ — dành trọn yêu thương, quà tặng và tiếng cười cho con trẻ.',
    description:
      'Ngày 1/6 nhắc nhở gia đình và xã hội quan tâm, bảo vệ và mang lại tuổi thơ hạnh phúc cho trẻ em. Cha mẹ thường đưa con đi chơi, tặng sách truyện hoặc tổ chức bữa tiệc nhỏ.',
    images: [
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/LittleChildren_in_Vietnam.jpg/960px-LittleChildren_in_Vietnam.jpg',
        caption: 'Nụ cười rạng rỡ của thiếu nhi Việt Nam ngày 1/6',
        credit: 'Wikimedia Commons · CC BY',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c7/Children_Hanoi_Vietnam.JPG/960px-Children_Hanoi_Vietnam.JPG',
        caption: 'Trẻ em Việt Nam vui tươi bên gia đình và bạn bè',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://live.staticflickr.com/8631/16481330969_ab871645bb_b.jpg',
        caption: 'Nụ cười hồn nhiên của tuổi thơ',
        credit: 'Flickr · CC BY',
      },
      {
        uri: 'https://live.staticflickr.com/8584/16585353727_cb411f5e81_b.jpg',
        caption: 'Niềm vui ngày Quốc tế Thiếu nhi 1/6',
        credit: 'Flickr · CC BY',
      },
    ],
    timeline: [
      { era: 'Năm 1949', title: 'Quyết định lấy 1/6 làm Ngày Thiếu nhi', detail: 'Liên đoàn Phụ nữ Dân chủ Quốc tế đề xướng.' },
      { era: 'Năm 1950', title: 'Việt Nam hưởng ứng lần đầu', detail: 'Trở thành ngày hội lớn của thiếu nhi cả nước.' },
    ],
  },
  {
    key: 'Ngày Gia đình Việt Nam',
    title: 'Ngày Gia đình Việt Nam (28/06)',
    lunar: false,
    publicHoliday: false,
    month: 6,
    day: 28,
    category: 'FAMILY',
    summary: 'Tôn vinh giá trị mái ấm gia đình Việt — “Bữa cơm gia đình ấm áp yêu thương”.',
    description:
      'Được Thủ tướng Chính phủ chọn từ năm 2001, ngày 28/6 hằng năm nhắc nhở mỗi thành viên dành thời gian cho mái ấm, cùng nấu bữa cơm sum họp và gìn giữ truyền thống tốt đẹp qua nhiều thế hệ.',
    images: [
      {
        local: require('../../../assets/brand/family-hero-light.jpg'),
        caption: 'Đại gia đình ba thế hệ Việt Nam sum vầy hạnh phúc',
        credit: 'Famora Editorial Illustration',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/b/b2/Vietnamese_family_daily_meal.jpg',
        caption: 'Bữa cơm gia đình Việt Nam đầm ấm sum vầy',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        local: require('../../../assets/brand/family-hero-dark.jpg'),
        caption: 'Mái ấm gia đình Việt bên nhau buổi tối bình yên',
        credit: 'Famora Artwork',
      },
      {
        uri: 'https://live.staticflickr.com/5320/7094974491_2e422dc93e_b.jpg',
        caption: 'Không khí ấm áp bên mâm cơm truyền thống',
        credit: 'Flickr · CC BY',
      },
    ],
    timeline: [
      { era: '28/06/2000', title: 'Chỉ thị 55-CT/TW về công tác gia đình', detail: 'Đặt nền móng cho việc tôn vinh vai trò gia đình trong xã hội mới.' },
      { era: '04/05/2001', title: 'Quyết định 72/2001/QĐ-TTg', detail: 'Chính thức lấy ngày 28/6 hằng năm là Ngày Gia đình Việt Nam.' },
    ],
  },
  {
    key: 'Ngày Thương binh - Liệt sĩ',
    title: 'Ngày Thương binh - Liệt sĩ (27/07)',
    lunar: false,
    publicHoliday: false,
    month: 7,
    day: 27,
    category: 'NATIONAL',
    summary: 'Uống nước nhớ nguồn — tri ân các anh hùng liệt sĩ, thương binh và gia đình có công.',
    description:
      'Ngày 27/7 hằng năm là dịp toàn dân tưởng nhớ, biết ơn những người đã hy sinh xương máu vì độc lập, tự do của Tổ quốc, đồng thời thăm hỏi các gia đình chính sách, Mẹ Việt Nam Anh hùng.',
    images: [
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/13/Dai_tuong_niem_Bac_Son.JPG/960px-Dai_tuong_niem_Bac_Son.JPG',
        caption: 'Đài tưởng niệm các Anh hùng Liệt sĩ tại đường Bắc Sơn, Hà Nội',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/cf/Vietnam_War_Memorial_Hanoi_0336.JPG/960px-Vietnam_War_Memorial_Hanoi_0336.JPG',
        caption: 'Không gian trang nghiêm tưởng niệm công ơn các Anh hùng Liệt sĩ',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/eb/Vietnam_War_Memorial_Hanoi_0335.JPG/960px-Vietnam_War_Memorial_Hanoi_0335.JPG',
        caption: 'Đài tưởng niệm Bắc Sơn — biểu tượng đạo lý Uống nước nhớ nguồn',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://live.staticflickr.com/2943/15328265771_5ce4e568ab_b.jpg',
        caption: 'Nén hương thành kính tri ân ngày 27/7',
        credit: 'Flickr · CC BY',
      },
    ],
    timeline: [
      { era: '27/07/1947', title: 'Ngày Thương binh toàn quốc đầu tiên', detail: 'Tổ chức tại Phú Minh, Đại Từ, Thái Nguyên.' },
      { era: 'Từ 1955', title: 'Đổi tên thành Ngày Thương binh - Liệt sĩ', detail: 'Khắc sâu đạo lý “Uống nước nhớ nguồn”.' },
    ],
  },
  {
    key: 'Cách mạng tháng Tám',
    title: 'Kỷ niệm Cách mạng tháng Tám (19/08)',
    lunar: false,
    publicHoliday: false,
    month: 8,
    day: 19,
    category: 'NATIONAL',
    summary: 'Mốc son lịch sử mùa thu năm 1945 mở ra kỷ nguyên độc lập dân tộc.',
    description:
      'Ngày 19/8/1945, cuộc Tổng khởi nghĩa giành chính quyền thắng lợi tại Quảng trường Nhà hát Lớn Hà Nội, tạo tiền đề cho sự ra đời của nước Việt Nam Dân chủ Cộng hòa ngày 2/9/1945.',
    images: [
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/13/Hanoi_Opera_House.JPG/960px-Hanoi_Opera_House.JPG',
        caption: 'Quảng trường Nhà hát Lớn Hà Nội — nơi diễn ra mít tinh Tổng khởi nghĩa 19/8/1945',
        credit: 'Wikimedia Commons · CC BY',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/52/Hanoi_-_Opera_House.jpg/960px-Hanoi_-_Opera_House.jpg',
        caption: 'Nhà hát Lớn Hà Nội — chứng nhân lịch sử Cách mạng tháng Tám',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2e/Hanoi_Opera_House_-_2003.jpg/960px-Hanoi_Opera_House_-_2003.jpg',
        caption: 'Kiến trúc biểu tượng tại Quảng trường Cách mạng tháng Tám',
        credit: 'Wikimedia Commons · CC0',
      },
      {
        uri: 'https://live.staticflickr.com/8023/7380607202_2b01db429b_b.jpg',
        caption: 'Cờ đỏ sao vàng rợp phố phường mùa thu tháng Tám',
        credit: 'Flickr · CC BY',
      },
    ],
    timeline: [
      { era: '19/08/1945', title: 'Tổng khởi nghĩa tại Hà Nội', detail: 'Nhân dân Thủ đô giành chính quyền thắng lợi.' },
      { era: '02/09/1945', title: 'Tuyên ngôn Độc lập', detail: 'Khai sinh nước Việt Nam độc lập.' },
    ],
  },
  {
    key: 'Quốc khánh',
    title: 'Quốc khánh nước CHXHCN Việt Nam (02/09)',
    lunar: false,
    publicHoliday: true,
    month: 9,
    day: 2,
    category: 'NATIONAL',
    summary: 'Kỷ niệm Chủ tịch Hồ Chí Minh đọc Tuyên ngôn Độc lập tại Quảng trường Ba Đình.',
    description:
      'Ngày 2/9/1945 tại Quảng trường Ba Đình lịch sử, Chủ tịch Hồ Chí Minh đã đọc bản Tuyên ngôn Độc lập khai sinh nước Việt Nam Dân chủ Cộng hòa. Ngày Quốc khánh là dịp tự hào dân tộc, treo cờ Tổ quốc và sum vầy gia đình.',
    images: [
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/35/L%C4%83ng_Ch%E1%BB%A7_t%E1%BB%8Bch_H%E1%BB%93_Ch%C3%AD_Minh%2C_H%C3%A0_N%E1%BB%99i.jpeg/960px-L%C4%83ng_Ch%E1%BB%A7_t%E1%BB%8Bch_H%E1%BB%93_Ch%C3%AD_Minh%2C_H%C3%A0_N%E1%BB%99i.jpeg',
        caption: 'Quảng trường Ba Đình lịch sử — nơi khai sinh nước Việt Nam độc lập ngày 2/9',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/dd/Hanoi_Vietnam_Mausoleum-of-Ho-Chi-Minh-01.jpg/960px-Hanoi_Vietnam_Mausoleum-of-Ho-Chi-Minh-01.jpg',
        caption: 'Quảng trường Ba Đình trang nghiêm ngày Quốc khánh',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://live.staticflickr.com/8023/7380607202_2b01db429b_b.jpg',
        caption: 'Cờ Tổ quốc tung bay dịp Tết Độc lập 2/9',
        credit: 'Flickr · CC BY',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/57/Ho_Chi_Minh_mausoleum_in_2003.jpg/960px-Ho_Chi_Minh_mausoleum_in_2003.jpg',
        caption: 'Lăng Chủ tịch Hồ Chí Minh nhìn từ đường Hùng Vương',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
    ],
    timeline: [
      { era: '02/09/1945', title: 'Tuyên ngôn Độc lập', detail: 'Khai sinh nước Việt Nam độc lập tại Quảng trường Ba Đình.' },
      { era: 'Từ năm 2021', title: 'Nghỉ lễ 2 ngày dịp Quốc khánh', detail: 'Theo Bộ luật Lao động 2019, người lao động được nghỉ 2 ngày dịp 2/9.' },
    ],
  },
  {
    key: 'Giải phóng Thủ đô',
    title: 'Ngày Giải phóng Thủ đô (10/10)',
    lunar: false,
    publicHoliday: false,
    month: 10,
    day: 10,
    category: 'NATIONAL',
    summary: 'Kỷ niệm ngày tiếp quản Thủ đô Hà Nội 10/10/1954 qua năm cửa ô lịch sử.',
    description:
      'Ngày 10/10/1954, các đoàn quân chiến thắng tiến qua Cầu Long Biên và năm cửa ô vào tiếp quản Thủ đô Hà Nội trong niềm hân hoan của hàng vạn người dân.',
    images: [
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/aa/%C3%94_Quan_Ch%C6%B0%E1%BB%9Fng.jpg/960px-%C3%94_Quan_Ch%C6%B0%E1%BB%9Fng.jpg',
        caption: 'Ô Quan Chưởng — cửa ô lịch sử đón đoàn quân tiến về Hà Nội ngày 10/10',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/49/C%E1%BA%A7u_Long_Bi%C3%AAn.jpg/960px-C%E1%BA%A7u_Long_Bi%C3%AAn.jpg',
        caption: 'Cầu Long Biên — chứng nhân ngày tiếp quản Thủ đô 10/10/1954',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/1/1c/Hoan_Kiem.jpg',
        caption: 'Tháp Rùa — biểu tượng ngàn năm văn hiến của Hà Nội',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2d/Hanoi%2C_Vietnam%2C_Tree_branches_at_Hoan_Kiem_Lake.jpg/960px-Hanoi%2C_Vietnam%2C_Tree_branches_at_Hoan_Kiem_Lake.jpg',
        caption: 'Sắc thu tháng Mười dịu dàng quanh Hồ Gươm',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
    ],
    timeline: [
      { era: '10/10/1954', title: 'Tiếp quản Thủ đô', detail: 'Mở ra trang sử mới hòa bình và phát triển cho Hà Nội.' },
    ],
  },
  {
    key: 'Ngày Phụ nữ Việt Nam',
    title: 'Ngày Phụ nữ Việt Nam (20/10)',
    lunar: false,
    publicHoliday: false,
    month: 10,
    day: 20,
    category: 'FAMILY',
    summary: 'Tôn vinh phụ nữ Việt Nam “Anh hùng, bất khuất, trung hậu, đảm đang”.',
    description:
      'Ngày 20/10 là dịp tôn vinh bà, mẹ, vợ và chị em phụ nữ Việt Nam. Cả nhà cùng sum vầy, tặng hoa tươi và bày tỏ lòng biết ơn.',
    images: [
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/74/Three_girls_with_pink_ao_dai.jpg/960px-Three_girls_with_pink_ao_dai.jpg',
        caption: 'Vẻ đẹp dịu dàng phụ nữ Việt trong tà áo dài truyền thống',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/65/Woman_wearing_Ao_Dai.jpg/960px-Woman_wearing_Ao_Dai.jpg',
        caption: 'Nét duyên tà áo dài phụ nữ Việt Nam ngày 20/10',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://live.staticflickr.com/7583/16051650498_22861d82ac_b.jpg',
        caption: 'Bó hoa tươi thắm gửi tặng bà và mẹ ngày 20/10',
        credit: 'Flickr · CC BY',
      },
      {
        uri: 'https://live.staticflickr.com/5320/7099106625_3a903e2ed6_b.jpg',
        caption: 'Hoa hồng tri ân những người phụ nữ giữ lửa mái ấm',
        credit: 'Flickr · CC BY',
      },
    ],
    timeline: [
      { era: '20/10/1930', title: 'Thành lập Hội Phụ nữ Phản đế Việt Nam', detail: 'Tiền thân của Hội Liên hiệp Phụ nữ Việt Nam ngày nay.' },
    ],
  },
  {
    key: 'Ngày Nhà giáo Việt Nam',
    title: 'Ngày Nhà giáo Việt Nam (20/11)',
    lunar: false,
    publicHoliday: false,
    month: 11,
    day: 20,
    category: 'FAMILY',
    summary: 'Tôn sư trọng đạo — tri ân thầy cô giáo đã dìu dắt bao thế hệ học trò.',
    description:
      'Ngày 20/11 hằng năm là dịp học sinh, sinh viên và các gia đình gửi lời cảm ơn sâu sắc tới thầy cô giáo qua những bó hoa hướng dương rực rỡ và lời thăm hỏi chân thành.',
    images: [
      {
        uri: 'https://live.staticflickr.com/65535/50366454337_7d676d8dd1_b.jpg',
        caption: 'Hoa hướng dương tri ân thầy cô ngày 20/11',
        credit: 'Flickr · CC BY',
      },
      {
        uri: 'https://live.staticflickr.com/1315/1418724603_9823bfd598_b.jpg',
        caption: 'Bó hoa tươi gửi tặng người lái đò thầm lặng',
        credit: 'Flickr · CC BY',
      },
      {
        uri: 'https://live.staticflickr.com/2869/9452699902_421a5b88b0_b.jpg',
        caption: 'Sắc vàng ấm áp mừng Ngày Nhà giáo Việt Nam',
        credit: 'Flickr · CC BY',
      },
      {
        uri: 'https://live.staticflickr.com/4126/4967758825_9bfddf674d_b.jpg',
        caption: 'Bó hoa hướng dương rực rỡ tri ân thầy cô',
        credit: 'Flickr · CC BY',
      },
    ],
    timeline: [
      { era: '20/11/1958', title: 'Quốc tế Hiến chương các nhà giáo lần đầu tại VN', detail: 'Được tổ chức rộng rãi tại miền Bắc.' },
      { era: '28/09/1982', title: 'Chính thức là Ngày Nhà giáo Việt Nam', detail: 'Hội đồng Bộ trưởng ban hành quyết định lấy 20/11 hằng năm.' },
    ],
  },
  {
    key: 'Ngày thành lập QĐND VN',
    title: 'Ngày thành lập QĐND Việt Nam (22/12)',
    lunar: false,
    publicHoliday: false,
    month: 12,
    day: 22,
    category: 'NATIONAL',
    summary: 'Kỷ niệm Ngày thành lập Quân đội Nhân dân Việt Nam & Ngày hội Quốc phòng toàn dân.',
    description:
      'Ngày 22/12/1944, Đội Việt Nam Tuyên truyền Giải phóng quân — tiền thân của Quân đội Nhân dân Việt Nam — được thành lập tại Cao Bằng, mở đầu truyền thống anh hùng “Bộ đội Cụ Hồ”.',
    images: [
      {
        local: require('../../../assets/holidays/qdnd-22-12.jpg'),
        caption: 'Hình tượng chiến sĩ Bộ đội Cụ Hồ kiên trung dưới Quân kỳ Quyết thắng',
        credit: 'Famora Editorial Illustration',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/78/Long_bien_bridge.jpg/960px-Long_bien_bridge.jpg',
        caption: 'Truyền thống lịch sử hào hùng bảo vệ non sông Việt Nam',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://live.staticflickr.com/8023/7380607202_2b01db429b_b.jpg',
        caption: 'Quốc kỳ Việt Nam tung bay trong Ngày hội Quốc phòng toàn dân',
        credit: 'Flickr · CC BY',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/dd/Hanoi_Vietnam_Mausoleum-of-Ho-Chi-Minh-01.jpg/960px-Hanoi_Vietnam_Mausoleum-of-Ho-Chi-Minh-01.jpg',
        caption: 'Đội tiêu binh danh dự tại Quảng trường Ba Đình',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
    ],
    timeline: [
      { era: '22/12/1944', title: 'Thành lập Đội VN Tuyên truyền Giải phóng quân', detail: 'Gồm 34 chiến sĩ do Đại tướng Võ Nguyên Giáp chỉ huy.' },
      { era: 'Từ 1989', title: 'Ngày hội Quốc phòng toàn dân', detail: 'Tôn vinh truyền thống bảo vệ Tổ quốc.' },
    ],
  },
  {
    key: 'Lễ Giáng sinh',
    title: 'Lễ Giáng sinh (25/12)',
    lunar: false,
    publicHoliday: false,
    month: 12,
    day: 25,
    category: 'INTERNATIONAL',
    summary: 'Đêm an lành, ấm áp ánh đèn và lời chúc bình an bên người thân.',
    description:
      'Lễ Giáng sinh (24–25/12) không chỉ là ngày lễ lớn của đồng bào Công giáo, Tin Lành mà còn trở thành dịp sinh hoạt văn hóa ấm áp tại Việt Nam. Đường phố, nhà thờ rực rỡ ánh đèn, gia đình bạn bè trao nhau quà và lời chúc an lành.',
    images: [
      {
        local: require('../../../assets/holidays/giangsinh.jpg'),
        caption: 'Đêm Giáng sinh ấm áp trước Nhà thờ Đức Bà Sài Gòn',
        credit: 'Famora AI Illustration',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/62/Ho_Chi_Minh_City%2C_Notre-Dame_Basilica%2C_2020-01_CN-01.jpg/960px-Ho_Chi_Minh_City%2C_Notre-Dame_Basilica%2C_2020-01_CN-01.jpg',
        caption: 'Nhà thờ Đức Bà Sài Gòn — điểm hẹn mùa Noel',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/88/Christmas_Lights_in_Randfontein_2023_-_2.jpg/960px-Christmas_Lights_in_Randfontein_2023_-_2.jpg',
        caption: 'Ánh đèn lung linh mùa Giáng sinh an lành',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d9/2021-12-26_Christmas_tree_at_W%C3%B6rtplatz_Tauberbischofsheim_at_night.jpg/960px-2021-12-26_Christmas_tree_at_W%C3%B6rtplatz_Tauberbischofsheim_at_night.jpg',
        caption: 'Cây thông Noel rực rỡ đêm lễ hội',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
    ],
    timeline: [
      { era: 'Thế kỷ IV', title: 'Truyền thống kỷ niệm ngày 25/12', detail: 'Ngày lễ kỷ niệm sự ra đời của Chúa Giêsu lan tỏa khắp thế giới.' },
      { era: 'Tối 24/12', title: 'Đêm Vọng Giáng sinh', detail: 'Thời khắc cả gia đình sum vầy, tặng quà và dạo phố đón không khí se lạnh.' },
    ],
  },
  {
    key: 'Tết Nguyên Đán',
    title: 'Tết Nguyên Đán (01/01 ÂL)',
    lunar: true,
    publicHoliday: true,
    month: 1,
    day: 1,
    category: 'TRADITION',
    summary: 'Tết cổ truyền thiêng liêng nhất của dân tộc Việt Nam — dịp sum vầy và khởi đầu năm mới.',
    description:
      'Tết Nguyên Đán (Mùng 1 tháng Giêng Âm lịch) là lễ hội lớn nhất trong năm của người Việt, đánh dấu thời khắc chuyển giao giữa năm cũ và năm mới. Gia đình quây quần bên mâm cơm tất niên, gói bánh chưng, chưng hoa đào hoa mai, thắp hương tưởng nhớ tổ tiên.',
    images: [
      {
        local: require('../../../assets/holidays/tet-nguyen-dan.jpg'),
        caption: 'Đại gia đình Việt sum vầy trao lì xì bên bánh chưng, hoa mai hoa đào ngày Mùng 1 Tết',
        credit: 'Famora Editorial Illustration',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ec/Banh_chung_vuong.jpg/960px-Banh_chung_vuong.jpg',
        caption: 'Bánh chưng vuông xanh dâng cúng gia tiên ngày Tết',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://live.staticflickr.com/5070/5691464665_b9c9d8cd87_b.jpg',
        caption: 'Sắc hoa đào khoe thắm đón xuân về',
        credit: 'Flickr · CC BY',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/98/Ochna_integerrima5.jpg/960px-Ochna_integerrima5.jpg',
        caption: 'Hoa mai vàng nở rộ đón Tết cổ truyền',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
    ],
    timeline: [
      { era: '23 tháng Chạp', title: 'Tiễn ông Công ông Táo', detail: 'Dọn dẹp nhà cửa, lau dọn bàn thờ và làm lễ tiễn Táo Quân chầu trời.' },
      { era: 'Đêm 30 / 29 Tết', title: 'Cúng Giao thừa đón năm mới', detail: 'Cúng ngoài trời và trong nhà vào giờ Tý, cầu một năm mưa thuận gió hòa.' },
      { era: 'Mùng 1 – Mùng 3', title: 'Chúc Tết & Hóa vàng', detail: 'Mùng 1 cha, mùng 2 mẹ, mùng 3 thầy; làm lễ hóa vàng tiễn gia tiên.' },
    ],
    ritualId: 'tet-mung-1',
  },
  {
    key: 'Vía Thần Tài',
    title: 'Ngày Vía Thần Tài (10/01 ÂL)',
    lunar: true,
    publicHoliday: false,
    month: 1,
    day: 10,
    category: 'TRADITION',
    summary: 'Mùng 10 tháng Giêng — ngày cầu tài lộc, hanh thông công việc và kinh doanh.',
    description:
      'Ngày Vía Thần Tài (mùng 10 tháng Giêng Âm lịch) là dịp các gia đình và người làm kinh doanh sửa soạn mâm cúng Thần Tài – Thổ Địa với bộ tam sên, cá lóc nướng, hoa tươi và trái cây ngũ quả để cầu một năm làm ăn thuận lợi.',
    images: [
      {
        local: require('../../../assets/holidays/via-than-tai.jpg'),
        caption: 'Mâm lễ và kim nguyên bảo dâng cúng ngày Vía Thần Tài mùng 10 tháng Giêng',
        credit: 'Famora Editorial Illustration',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/67/CV_L%C3%AA_Th%E1%BB%8B_Ri%C3%AAng_2022_%28%C3%B4ng_Th%E1%BA%A7n_T%C3%A0i%29_%2811%29.jpg/960px-CV_L%C3%AA_Th%E1%BB%8B_Ri%C3%AAng_2022_%28%C3%B4ng_Th%E1%BA%A7n_T%C3%A0i%29_%2811%29.jpg',
        caption: 'Hình tượng Ông Thần Tài mang tài lộc đầu xuân',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/aa/Mi%E1%BA%BFu_H%C3%B2a_T%C3%A2y_n%C4%83m_2022_%28B%C3%A0n_th%E1%BB%9D_Th%E1%BA%A7n_T%C3%A0i_Th%E1%BB%95_%C4%90%E1%BB%8Ba%29_%281%29.jpg/960px-Mi%E1%BA%BFu_H%C3%B2a_T%C3%A2y_n%C4%83m_2022_%28B%C3%A0n_th%E1%BB%9D_Th%E1%BA%A7n_T%C3%A0i_Th%E1%BB%95_%C4%90%E1%BB%8Ba%29_%281%29.jpg',
        caption: 'Bàn thờ Thần Tài – Thổ Địa truyền thống',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/55/Ch%C3%B9a_Ph%C3%A1p_Gi%E1%BB%9Bi_n%C4%83m_2022_%28Ban_th%E1%BB%9D_Th%E1%BA%A7n_T%C3%A0i%29_%289%29.jpg/960px-Ch%C3%B9a_Ph%C3%A1p_Gi%E1%BB%9Bi_n%C4%83m_2022_%28Ban_th%E1%BB%9D_Th%E1%BA%A7n_T%C3%A0i%29_%289%29.jpg',
        caption: 'Hương hoa dâng cúng ngày Vía Thần Tài',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
    ],
    timeline: [
      { era: 'Sáng mùng 10', title: 'Lau dọn ban Thần Tài', detail: 'Dùng nước sạch hoặc nước lá bưởi lau sạch tượng Thần Tài – Ông Địa.' },
      { era: 'Giờ Thìn (7h–9h)', title: 'Dâng lễ & khấn cầu tài lộc', detail: 'Thắp hương vào giờ đẹp buổi sáng để đón vượng khí đầu năm.' },
    ],
    ritualId: 'via-than-tai',
  },
  {
    key: 'Rằm tháng Giêng',
    title: 'Tết Nguyên Tiêu (15/01 ÂL)',
    lunar: true,
    publicHoliday: false,
    month: 1,
    day: 15,
    category: 'TRADITION',
    summary: '“Lễ Phật quanh năm không bằng Rằm tháng Giêng” — cầu bình an đầu năm.',
    description:
      'Tết Nguyên Tiêu là đêm trăng tròn đầu tiên của năm mới. Người Việt có truyền thống làm mâm cỗ cúng gia tiên, đi lễ chùa cầu an và giữ tâm thanh tịnh.',
    images: [
      {
        local: require('../../../assets/holidays/ram-thang-gieng.jpg'),
        caption: 'Trăng rằm Nguyên Tiêu tỏa sáng trên mái chùa cổ và hồ hoa đăng cầu an',
        credit: 'Famora Editorial Illustration',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/9/90/One_Pillar_Pagoda_Hanoi.jpg',
        caption: 'Chùa Một Cột — biểu tượng văn hóa tâm linh Việt Nam',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://live.staticflickr.com/5297/5412370989_f944728a80_b.jpg',
        caption: 'Đi lễ chùa đầu xuân cầu bình an cho cả gia đình',
        credit: 'Flickr · CC BY',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7a/Ph%E1%BB%91_Ch%C3%B9a_M%E1%BB%99t_C%E1%BB%99t%2C_H%C3%A0_N%E1%BB%99i_001.JPG/960px-Ph%E1%BB%91_Ch%C3%B9a_M%E1%BB%99t_C%E1%BB%99t%2C_H%C3%A0_N%E1%BB%99i_001.JPG',
        caption: 'Không gian chùa thanh tịnh ngày Rằm tháng Giêng',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
    ],
    timeline: [
      { era: 'Sáng 15 tháng Giêng', title: 'Cúng Phật & Gia tiên tại gia', detail: 'Chuẩn bị mâm cơm chay hoặc mặn trang trọng dâng lên gia tiên.' },
      { era: 'Chiều tối', title: 'Lễ chùa cầu bình an', detail: 'Gia đình cùng đi lễ chùa, thả đèn hoa đăng hoặc cầu sức khỏe.' },
    ],
    ritualId: 'ram-thang-gieng',
  },
  {
    key: 'Tết Hàn thực',
    title: 'Tết Hàn thực (03/03 ÂL)',
    lunar: true,
    publicHoliday: false,
    month: 3,
    day: 3,
    category: 'TRADITION',
    summary: 'Ngày làm bánh trôi, bánh chay dâng cúng gia tiên nhớ về cội nguồn.',
    description:
      'Tết Hàn thực diễn ra vào ngày mùng 3 tháng 3 Âm lịch. Cả nhà cùng nặn những viên bánh trôi, bánh chay trắng tròn tượng trưng cho sự thanh khiết, sum họp để dâng lên bàn thờ tổ tiên.',
    images: [
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e3/B%C3%A1nh_Tr%C3%B4i_N%C6%B0%E1%BB%9Bc.png/960px-B%C3%A1nh_Tr%C3%B4i_N%C6%B0%E1%BB%9Bc.png',
        caption: 'Đĩa bánh trôi nước vừng trắng đặc trưng ngày mùng 3/3 Âm lịch',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/b/ba/Banhchay.JPG',
        caption: 'Bát bánh chay đậu xanh thanh mát dâng cúng gia tiên',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/74/B%C3%A1nh_tr%C3%B4i_n%C6%B0%E1%BB%9Bc.png/960px-B%C3%A1nh_tr%C3%B4i_n%C6%B0%E1%BB%9Bc.png',
        caption: 'Những viên bánh trôi tròn đầy sum họp gia đình Việt',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/b/b2/Vietnamese_family_daily_meal.jpg',
        caption: 'Sum vầy bên mâm lễ truyền thống ngày Hàn thực',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
    ],
    timeline: [
      { era: 'Sáng 3/3 ÂL', title: 'Làm bánh trôi, bánh chay', detail: 'Bột nếp, đường phên, đỗ xanh và vừng rang thơm.' },
      { era: 'Trước trưa', title: 'Dâng hương tưởng nhớ tổ tiên', detail: 'Thắp hương cúng gia tiên và cùng con cháu thụ lộc.' },
    ],
    ritualId: 'mung-1-ram',
  },
  {
    key: 'Giỗ Tổ Hùng Vương',
    title: 'Giỗ Tổ Hùng Vương (10/03 ÂL)',
    lunar: true,
    publicHoliday: true,
    month: 3,
    day: 10,
    category: 'NATIONAL',
    summary: 'Quốc lễ tưởng nhớ công lao dựng nước của các Vua Hùng tại Đất Tổ Phú Thọ.',
    description:
      '“Dù ai đi ngược về xuôi / Nhớ ngày Giỗ Tổ mùng mười tháng ba”. Tín ngưỡng thờ cúng Hùng Vương đã được UNESCO vinh danh là Di sản văn hóa phi vật thể đại diện của nhân loại.',
    images: [
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/be/C%E1%BB%95ng_%C4%91%E1%BB%81n_H%C3%B9ng_%28Ph%C3%BA_Th%E1%BB%8D%29.jpg/960px-C%E1%BB%95ng_%C4%91%E1%BB%81n_H%C3%B9ng_%28Ph%C3%BA_Th%E1%BB%8D%29.jpg',
        caption: 'Cổng Đền Hùng tại núi Nghĩa Lĩnh, Phú Thọ',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1a/%C4%90%E1%BB%81n_H%C3%B9ng%2C_Ph%C3%BA_Th%E1%BB%8D_%281%29.jpg/960px-%C4%90%E1%BB%81n_H%C3%B9ng%2C_Ph%C3%BA_Th%E1%BB%8D_%281%29.jpg',
        caption: 'Khu di tích lịch sử Đền Hùng, Phú Thọ',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ec/Banh_chung_vuong.jpg/960px-Banh_chung_vuong.jpg',
        caption: 'Bánh chưng dâng cúng các Vua Hùng',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bc/%C4%90%E1%BB%81n_H%C3%B9ng.JPG/960px-%C4%90%E1%BB%81n_H%C3%B9ng.JPG',
        caption: 'Quần thể di tích Đền Hùng linh thiêng',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
    ],
    timeline: [
      { era: 'Thời đại Hùng Vương', title: 'Dựng nước Văn Lang', detail: '18 đời Vua Hùng đặt nền móng văn minh lúa nước.' },
      { era: 'Năm 2007', title: 'Ngày nghỉ lễ quốc gia', detail: 'Người lao động cả nước được nghỉ lễ hướng về cội nguồn.' },
      { era: 'Năm 2012', title: 'Di sản văn hóa phi vật thể UNESCO', detail: 'Được UNESCO vinh danh ngày 6/12/2012.' },
    ],
  },
  {
    key: 'Lễ Phật Đản',
    title: 'Đại lễ Phật Đản (15/04 ÂL)',
    lunar: true,
    publicHoliday: false,
    month: 4,
    day: 15,
    category: 'TRADITION',
    summary: 'Kỷ niệm ngày Đức Phật Thích Ca Mâu Ni đản sinh — hướng về từ bi và bình an.',
    description:
      'Lễ Phật Đản (Rằm tháng Tư Âm lịch) là một trong những ngày lễ lớn nhất của Phật giáo, được Liên Hợp Quốc công nhận là Ngày Vesak.',
    images: [
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/9c/Ch%C3%B9a_Gi%C3%A1c_%C3%82n_%28ban_th%E1%BB%9D_Ph%E1%BA%ADt_%C4%90%E1%BA%A3n_sinh%2C_d%E1%BB%8Bp_%C4%90%E1%BA%A1i_L%E1%BB%85_Ph%E1%BA%ADt_%C4%91%E1%BA%A3n_sanh_n%C4%83m_2022%2C_nghi_th%E1%BB%A9c_t%E1%BA%AFm_Ph%E1%BA%ADt%29_%281%29.jpg/960px-Ch%C3%B9a_Gi%C3%A1c_%C3%82n_%28ban_th%E1%BB%9D_Ph%E1%BA%ADt_%C4%90%E1%BA%A3n_sinh%2C_d%E1%BB%8Bp_%C4%90%E1%BA%A1i_L%E1%BB%85_Ph%E1%BA%ADt_%C4%91%E1%BA%A3n_sanh_n%C4%83m_2022%2C_nghi_th%E1%BB%A9c_t%E1%BA%AFm_Ph%E1%BA%ADt%29_%281%29.jpg',
        caption: 'Nghi thức Tắm Phật dịp Đại lễ Phật Đản tại Việt Nam',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/9c/Dai_le_vesak_sa_dec.JPG/960px-Dai_le_vesak_sa_dec.JPG',
        caption: 'Đại lễ Vesak tại Sa Đéc, Đồng Tháp',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/84/Bangkok_Vesak_-_2017-05-07_%28015%29.jpg/960px-Bangkok_Vesak_-_2017-05-07_%28015%29.jpg',
        caption: 'Đèn hoa rực rỡ mùa Phật Đản',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/02/Bangkok_Vesak_-_2017-05-07_%28034%29.jpg/960px-Bangkok_Vesak_-_2017-05-07_%28034%29.jpg',
        caption: 'Không khí trang nghiêm trong lễ Vesak',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
    ],
    timeline: [
      { era: 'Thế kỷ VI TCN', title: 'Đức Phật đản sinh tại vườn Lâm Tỳ Ni', detail: 'Mang thông điệp từ bi và trí tuệ.' },
      { era: 'Năm 1999', title: 'Liên Hợp Quốc công nhận Vesak', detail: 'Trở thành lễ hội văn hóa tôn giáo quốc tế.' },
    ],
  },
  {
    key: 'Tết Đoan Ngọ',
    title: 'Tết Đoan Ngọ (05/05 ÂL)',
    lunar: true,
    publicHoliday: false,
    month: 5,
    day: 5,
    category: 'TRADITION',
    summary: 'Tết “giết sâu bọ” giữa mùa hạ — thưởng thức cơm rượu nếp, bánh tro, trái cây.',
    description:
      'Diễn ra vào giờ Ngọ ngày mùng 5 tháng 5 Âm lịch, Tết Đoan Ngọ là dịp người Việt dâng cúng hoa quả mùa hè (mận, vải), cơm rượu nếp, bánh gio lên tổ tiên.',
    images: [
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0f/B%C3%A1nh_tro_m%E1%BA%ADt_m%C3%ADa.jpg/960px-B%C3%A1nh_tro_m%E1%BA%ADt_m%C3%ADa.jpg',
        caption: 'Bánh tro chấm mật mía — thức quà truyền thống đặc trưng Tết Đoan Ngọ Việt Nam',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c7/Litchis_au_march%C3%A9.JPG/960px-Litchis_au_march%C3%A9.JPG',
        caption: 'Vải thiều chín đỏ mọng mùa Tết Đoan Ngọ mùng 5/5',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/3/33/Lychee_%28Litchi_chinensis%29_%282858287136%29.jpg',
        caption: 'Trái cây mùa hạ dâng cúng gia tiên ngày mùng 5/5',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/76/Rambutan_5.jpg/960px-Rambutan_5.jpg',
        caption: 'Hoa quả nhiệt đới đầu hạ trong mâm lễ Đoan Ngọ',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
    ],
    timeline: [
      { era: 'Sáng sớm 5/5 ÂL', title: 'Ăn cơm rượu nếp, hoa quả chua', detail: 'Phong tục “giết sâu bọ” bảo vệ sức khỏe.' },
      { era: 'Giờ Ngọ (11h–13h)', title: 'Cúng gia tiên & hái lá thuốc', detail: 'Dâng lễ vật mùa hạ và phơi thảo dược.' },
    ],
    ritualId: 'tet-doan-ngo',
  },
  {
    key: 'Lễ Vu Lan',
    title: 'Lễ Vu Lan (15/07 ÂL)',
    lunar: true,
    publicHoliday: false,
    month: 7,
    day: 15,
    category: 'FAMILY',
    summary: 'Mùa báo hiếu cha mẹ, tưởng nhớ công ơn sinh thành và cầu siêu gia tiên.',
    description:
      'Lễ Vu Lan (15/7 Âm lịch) là dịp đặc biệt để mỗi người con bày tỏ lòng hiếu thảo với cha mẹ hiện tiền và tưởng nhớ ông bà tổ tiên đã khuất.',
    images: [
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/51/Ghost_Festival_Roses.jpg/960px-Ghost_Festival_Roses.jpg',
        caption: 'Bông hồng đỏ và trắng trong nghi lễ Bông hồng cài áo mùa Vu Lan tại Việt Nam',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e7/Vu_Lan_Thang_Hoi_PL_2559_Buddhist_temple_in_2015_02.jpg/960px-Vu_Lan_Thang_Hoi_PL_2559_Buddhist_temple_in_2015_02.jpg',
        caption: 'Không khí trang nghiêm Đại lễ Vu Lan báo hiếu tại chùa Việt',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/29/Collecting_lotus_flowers%2C_Vietnam.jpg/960px-Collecting_lotus_flowers%2C_Vietnam.jpg',
        caption: 'Đóa sen thanh khiết dâng Phật và cha mẹ mùa báo hiếu',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0d/Collecting_lotus_flowers%2C_Vietnam_%2843865815780%29.jpg/960px-Collecting_lotus_flowers%2C_Vietnam_%2843865815780%29.jpg',
        caption: 'Hương sen tháng Bảy tưởng nhớ công ơn sinh thành',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
    ],
    timeline: [
      { era: 'Đầu tháng 7 ÂL', title: 'Chuẩn bị lễ cúng gia tiên', detail: 'Chuẩn bị mâm cơm chay hoặc mặn tỏ lòng hiếu kính.' },
      { era: 'Rằm tháng 7', title: 'Bông hồng cài áo & báo hiếu', detail: 'Hoa hồng đỏ cho ai còn mẹ, hoa hồng trắng tưởng nhớ đấng sinh thành.' },
    ],
    ritualId: 'vu-lan',
  },
  {
    key: 'Tết Trung Thu',
    title: 'Tết Trung Thu (15/08 ÂL)',
    lunar: true,
    publicHoliday: false,
    month: 8,
    day: 15,
    category: 'FAMILY',
    summary: 'Tết đoàn viên và Tết thiếu nhi — rước đèn ông sao, múa lân và phá cỗ trông trăng.',
    description:
      'Tết Trung Thu (15/8 Âm lịch) là biểu tượng của sự đoàn tụ gia đình dưới ánh trăng tròn sáng nhất mùa thu. Trẻ em rước đèn lồng, còn người lớn quây quần thưởng trà, cắt bánh nướng bánh dẻo.',
    images: [
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/71/Den_ong_sao.JPG/960px-Den_ong_sao.JPG',
        caption: 'Đèn ông sao năm cánh — biểu tượng tuổi thơ mùa Tết Trung Thu Việt Nam',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/1/19/Mooncake1.jpg',
        caption: 'Bánh nướng Trung Thu truyền thống mùa đoàn viên',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/2/28/Hoi_An_lanterns_at_night.jpg',
        caption: 'Sắc đèn lồng rực rỡ đêm Rằm tháng Tám',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/60/LANTERNS_OF_HOI_AN_01.jpg/960px-LANTERNS_OF_HOI_AN_01.jpg',
        caption: 'Phố đèn lồng truyền thống lung linh về đêm',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
    ],
    timeline: [
      { era: 'Chiều 15/8 ÂL', title: 'Cúng gia tiên & bày mâm ngũ quả', detail: 'Bày mâm cỗ Trung Thu với bưởi, hồng, na, bánh nướng, bánh dẻo.' },
      { era: 'Tối Rằm', title: 'Rước đèn & phá cỗ trông trăng', detail: 'Cả gia đình quây quần bên trẻ nhỏ dưới ánh trăng rằm tháng Tám.' },
    ],
    ritualId: 'trung-thu',
  },
  {
    key: 'Tết Hạ Nguyên',
    title: 'Tết Hạ Nguyên / Cơm mới (15/10 ÂL)',
    lunar: true,
    publicHoliday: false,
    month: 10,
    day: 15,
    category: 'TRADITION',
    summary: 'Lễ mừng cơm mới vụ mùa — tạ ơn trời đất và tổ tiên sau một năm thu hoạch.',
    description:
      'Rằm tháng Mười Âm lịch (Tết Hạ Nguyên hay Tết Cơm mới) là dịp người Việt nấu cơm gạo nếp mới gặt dâng cúng ông bà tổ tiên để bày tỏ lòng biết ơn và cầu mùa màng bội thu.',
    images: [
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/de/Terraces_in_Che_Cu_Nha_commune,_Mu_Cang_Chai_(Unsplash).jpg/960px-Terraces_in_Che_Cu_Nha_commune,_Mu_Cang_Chai_(Unsplash).jpg',
        caption: 'Ruộng bậc thang lúa chín vàng mùa thu hoạch mừng Tết Cơm mới Việt Nam',
        credit: 'Wikimedia Commons · CC0',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/66/Mu_Cang_Chai_Town_-_Yen_Bai_-_Vietnam.jpg/960px-Mu_Cang_Chai_Town_-_Yen_Bai_-_Vietnam.jpg',
        caption: 'Mùa vàng no ấm trên khắp nẻo vùng cao Việt Nam',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://live.staticflickr.com/5283/5337645361_1c4d1b262d_b.jpg',
        caption: 'Hạt gạo nếp mới thơm dẻo dâng cúng ông bà tổ tiên',
        credit: 'Flickr · CC BY',
      },
      {
        uri: 'https://live.staticflickr.com/8258/8695255252_8818cdee62_b.jpg',
        caption: 'Cánh đồng lúa trĩu bông tạ ơn mưa thuận gió hòa',
        credit: 'Flickr · CC BY',
      },
    ],
    timeline: [
      { era: 'Rằm tháng 10 ÂL', title: 'Nấu cơm gạo mới dâng tổ tiên', detail: 'Tạ ơn trời đất cho mưa thuận gió hòa.' },
    ],
    ritualId: 'mung-1-ram',
  },
  {
    key: 'Ông Công Ông Táo',
    title: 'Lễ cúng Ông Công Ông Táo (23/12 ÂL)',
    lunar: true,
    publicHoliday: false,
    month: 12,
    day: 23,
    category: 'TRADITION',
    summary: 'Tiễn Táo Quân cưỡi cá chép về trời báo cáo chuyện gia đình trong năm qua.',
    description:
      'Ngày 23 tháng Chạp hằng năm là dịp các vị Thần Bếp lên thiên đình bẩm báo với Ngọc Hoàng về việc làm ăn, cư xử của gia chủ. Gia đình thường cúng trước 12 giờ trưa và phóng sinh cá chép đỏ.',
    images: [
      {
        local: require('../../../assets/holidays/ong-tao.jpg'),
        caption: 'Ba chú cá chép đỏ vượt mây vàng tiễn Ông Công Ông Táo chầu trời ngày 23 tháng Chạp',
        credit: 'Famora Editorial Illustration',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/9c/Red_carps.jpg/960px-Red_carps.jpg',
        caption: 'Cá chép đỏ cúng và phóng sinh ngày 23 tháng Chạp',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5f/Red_carps_2.jpg/960px-Red_carps_2.jpg',
        caption: 'Đàn cá chép đỏ khỏe mạnh chuẩn bị nghi thức phóng sinh',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2b/Red_and_white_carp_in_the_river.jpg/960px-Red_and_white_carp_in_the_river.jpg',
        caption: 'Thả cá chép nhẹ nhàng về sông hồ sạch',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
    ],
    timeline: [
      { era: 'Sáng 23 Chạp', title: 'Lau dọn bàn thờ, rút tỉa chân nhang', detail: 'Sắm mâm cơm, bộ mũ áo Táo Quân và 3 con cá chép sống.' },
      { era: 'Trước 12h trưa', title: 'Làm lễ & phóng sinh cá chép', detail: 'Đọc văn khấn trước giờ Ngọ rồi mang cá chép thả nhẹ nhàng ra sông hồ sạch.' },
    ],
    ritualId: 'ong-cong-ong-tao',
  },
  {
    key: 'Giao thừa',
    title: 'Lễ Giao thừa / Trừ Tịch (30 Tết)',
    lunar: true,
    publicHoliday: true,
    month: 12,
    day: 30,
    category: 'TRADITION',
    summary: 'Thời khắc thiêng liêng tiễn năm cũ, đón Hành Khiển năm mới lúc 0 giờ.',
    description:
      'Lễ Trừ Tịch diễn ra vào đúng thời khắc chuyển giao giữa năm cũ và năm mới (23h–1h đêm cuối năm Âm lịch), gồm hai lễ: cúng ngoài trời đón quan Hành Khiển mới và cúng trong nhà mời gia tiên về ăn Tết.',
    images: [
      {
        local: require('../../../assets/holidays/giao-thua.jpg'),
        caption: 'Mâm cúng Giao thừa ngoài trời ấm cúng dưới pháo hoa đêm 30 Tết cổ truyền',
        credit: 'Famora Editorial Illustration',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/ca/Newyears_fireworks_at_Round_Quarter_of_YHPV_18-02-2026_E2.jpg/960px-Newyears_fireworks_at_Round_Quarter_of_YHPV_18-02-2026_E2.jpg',
        caption: 'Pháo hoa rực rỡ thời khắc chuyển giao năm mới Âm lịch',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f1/Hanoi%2C_Vietnam%2C_Hoan_Kiem_Lake.jpg/960px-Hanoi%2C_Vietnam%2C_Hoan_Kiem_Lake.jpg',
        caption: 'Hồ Hoàn Kiếm — tâm điểm đón Giao thừa tại Thủ đô',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
      {
        uri: 'https://upload.wikimedia.org/wikipedia/commons/1/1c/Hoan_Kiem.jpg',
        caption: 'Tháp Rùa lung linh trong đêm Trừ Tịch',
        credit: 'Wikimedia Commons · CC BY-SA',
      },
    ],
    timeline: [
      { era: '23h30 – 00h00', title: 'Cúng Giao thừa ngoài trời', detail: 'Đặt mâm lễ trước cửa nhà để tiễn quan cũ, đón quan mới.' },
      { era: '00h00 – 00h30', title: 'Cúng gia tiên trong nhà', detail: 'Thắp hương bàn thờ gia tiên, cầu phúc lộc bình an cho cả gia đình.' },
    ],
    ritualId: 'giao-thua-trong-nha',
  },
];

const BY_KEY = new Map(HOLIDAYS_CATALOG.map(item => [item.key.toLowerCase(), item]));

export function findHolidayInfo(name: string): HolidayInfo | undefined {
  return BY_KEY.get(name.trim().toLowerCase());
}

/** Exact solar dates for Vietnamese lunar holidays (2025–2030), verified against backend LunarCalendar. */
const LUNAR_SOLAR_DATES: Record<string, IsoDate[]> = {
  'Tết Nguyên Đán': ['2025-01-29', '2026-02-17', '2027-02-06', '2028-01-26', '2029-02-13', '2030-02-02'],
  'Vía Thần Tài': ['2025-02-07', '2026-02-26', '2027-02-15', '2028-02-04', '2029-02-22', '2030-02-11'],
  'Rằm tháng Giêng': ['2025-02-12', '2026-03-03', '2027-02-20', '2028-02-09', '2029-02-27', '2030-02-16'],
  'Tết Hàn thực': ['2025-03-31', '2026-04-19', '2027-04-09', '2028-03-28', '2029-04-16', '2030-04-05'],
  'Giỗ Tổ Hùng Vương': ['2025-04-07', '2026-04-26', '2027-04-16', '2028-04-04', '2029-04-23', '2030-04-12'],
  'Lễ Phật Đản': ['2025-05-12', '2026-05-31', '2027-05-20', '2028-05-09', '2029-05-27', '2030-05-16'],
  'Tết Đoan Ngọ': ['2025-05-31', '2026-06-19', '2027-06-09', '2028-05-28', '2029-06-16', '2030-06-05'],
  'Lễ Vu Lan': ['2025-09-06', '2026-08-27', '2027-08-16', '2028-09-03', '2029-08-24', '2030-08-13'],
  'Tết Trung Thu': ['2025-10-06', '2026-09-25', '2027-09-15', '2028-10-03', '2029-09-22', '2030-09-12'],
  'Tết Hạ Nguyên': ['2025-12-04', '2026-11-23', '2027-11-12', '2028-11-30', '2029-11-20', '2030-11-10'],
  'Ông Công Ông Táo': ['2025-01-22', '2026-02-10', '2027-01-30', '2028-01-19', '2029-02-06', '2030-01-26'],
  'Giao thừa': ['2025-01-28', '2026-02-16', '2027-02-05', '2028-01-25', '2029-02-12', '2030-02-01'],
};

export interface HolidayTiming {
  nextDate?: IsoDate;
  daysUntilNext?: number;
  lastPastDate?: IsoDate;
  daysSincePast?: number;
}

export function resolveHolidayTiming(holiday: HolidayInfo, today: IsoDate): HolidayTiming {
  if (!holiday.lunar) {
    const { y } = parseIso(today);
    const thisYear = toIso({ y, m: holiday.month, d: holiday.day });
    const nextDate = thisYear >= today ? thisYear : toIso({ y: y + 1, m: holiday.month, d: holiday.day });
    const lastPastDate = thisYear < today ? thisYear : toIso({ y: y - 1, m: holiday.month, d: holiday.day });
    return {
      nextDate,
      daysUntilNext: diffDays(today, nextDate),
      lastPastDate,
      daysSincePast: diffDays(lastPastDate, today),
    };
  }

  const dates = LUNAR_SOLAR_DATES[holiday.key] ?? [];
  const nextDate = dates.find(d => d >= today);
  const pastDates = dates.filter(d => d < today);
  const lastPastDate = pastDates.length > 0 ? pastDates[pastDates.length - 1] : undefined;
  return {
    nextDate,
    daysUntilNext: nextDate ? diffDays(today, nextDate) : undefined,
    lastPastDate,
    daysSincePast: lastPastDate ? diffDays(lastPastDate, today) : undefined,
  };
}

export interface HolidayYearOccurrence {
  year: number;
  solarDate: IsoDate;
  daysDiff: number;
  weekday: string;
  isWeekend: boolean;
  lunarYearLabel?: string;
}

/** Upcoming multi-year occurrences enriched with weekday, weekend flag, and Can Chi year (supports up to year 2100). */
export function getHolidayTimelineYears(
  holiday: HolidayInfo,
  today: IsoDate,
  count = 5,
): HolidayYearOccurrence[] {
  const safeCount = Math.max(1, Math.min(count, 50));
  const { y } = parseIso(today);

  if (!holiday.lunar) {
    const thisYear = toIso({ y, m: holiday.month, d: holiday.day });
    const startYear = thisYear >= today ? y : y + 1;
    const results: HolidayYearOccurrence[] = [];
    for (let idx = 0; idx < safeCount && startYear + idx <= 2100; idx++) {
      const year = startYear + idx;
      const solarDate = toIso({ y: year, m: holiday.month, d: holiday.day });
      const wdIdx = weekdayMon0(solarDate);
      results.push({
        year,
        solarDate,
        daysDiff: diffDays(today, solarDate),
        weekday: weekdayName(solarDate),
        isWeekend: wdIdx >= 5,
      });
    }
    return results;
  }

  const results: HolidayYearOccurrence[] = [];
  for (let lunarYear = Math.max(1900, y - 1); lunarYear <= 2099 && results.length < safeCount; lunarYear++) {
    const solarDate = lunarToSolarIso(holiday.day, holiday.month, lunarYear, false, true);
    if (!solarDate || solarDate < today) {
      continue;
    }
    const year = parseIso(solarDate).y;
    const wdIdx = weekdayMon0(solarDate);
    results.push({
      year,
      solarDate,
      daysDiff: diffDays(today, solarDate),
      weekday: weekdayName(solarDate),
      isWeekend: wdIdx >= 5,
      lunarYearLabel: canChiYear(lunarYear),
    });
  }
  return results;
}
