export type RitualCategory = 'COMMON' | 'TET' | 'FORTUNE' | 'HOME_FAMILY';

export interface RitualOffering {
  id: string;
  item: string;
  note?: string;
}

export interface RitualGuide {
  id: string;
  category: RitualCategory;
  title: string;
  occasion: string;
  shortDesc: string;
  offerings: RitualOffering[];
  notes: string[];
  prayer: string;
}

export const RITUAL_CATEGORY_LABELS: Record<RitualCategory, string> = {
  COMMON: 'Thường dùng',
  TET: 'Tết & Cuối năm',
  FORTUNE: 'Thần Tài - Khai trương',
  HOME_FAMILY: 'Gia đạo & Tâm linh',
};

export const RITUALS_CATALOG: RitualGuide[] = [
  {
    id: 'mung-1-ram',
    category: 'COMMON',
    title: 'Văn khấn Mùng 1 và ngày Rằm hàng tháng',
    occasion: 'Cúng vào sáng hoặc chiều ngày Mùng 1 và ngày Rằm (15) Âm lịch hàng tháng.',
    shortDesc: 'Cúng Thổ Công và Gia tiên cầu bình an, sức khỏe, gia đạo hòa thuận.',
    offerings: [
      { id: 'm1-1', item: 'Hương (nhang), đèn hoặc nến' },
      { id: 'm1-2', item: 'Hoa tươi (hoa cúc vàng, hoa hồng)' },
      { id: 'm1-3', item: 'Đĩa trái cây tươi ngũ quả' },
      { id: 'm1-4', item: 'Trầu cau, nước sạch, chén rượu hoặc trà' },
      { id: 'm1-5', item: 'Xôi gấc / bánh kẹo hoặc mâm cơm chay/mặn tùy tâm' },
    ],
    notes: [
      'Lau dọn bàn thờ sạch sẽ, thay nước mới trước khi thắp hương.',
      'Ăn mặc chỉnh tề, giữ tâm thanh tịnh khi hành lễ.',
      'Nên cúng vào buổi sáng hoặc trước khi mặt trời lặn.',
    ],
    prayer: `Nam mô A Di Đà Phật! (3 lần)

Con lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.
Con kính lạy Hoàng Thiên Hậu Thổ chư vị Tôn thần.
Con kính lạy ngài Đông Trù Tư Mệnh Táo Phủ Thần Quân, ngài Bản gia Thổ Địa Long Mạch Tôn thần.
Con kính lạy các ngài Ngũ phương, Ngũ thổ, Phúc đức Tôn thần.
Con kính lạy Tổ tiên nội ngoại, chư vị Hương linh gia tộc họ...

Hôm nay là ngày... tháng... năm... (Âm lịch)
Tín chủ con là: ...
Ngụ tại: ...

Thành tâm sửa biện hương hoa, lễ vật, trà quả dâng lên trước án. Kính mời chư vị Tôn thần cùng Tổ tiên nội ngoại giáng lâm trước án, chứng giám lòng thành, thụ hưởng lễ vật.
Cúi xin phù hộ độ trì cho gia đình chúng con được bình an, mạnh khỏe, công việc hanh thông, gia đạo hòa thuận, vạn sự tốt lành.

Chúng con lễ bạc tâm thành, cúi xin chứng giám.
Nam mô A Di Đà Phật! (3 lần)`,
  },
  {
    id: 'trung-thu',
    category: 'COMMON',
    title: 'Văn khấn Tết Trung Thu (Rằm tháng 8)',
    occasion: 'Cúng gia tiên và Thần linh chiều hoặc tối ngày 15/8 Âm lịch.',
    shortDesc: 'Cầu đoàn viên, sức khỏe và bình an cho con cháu trong gia đình.',
    offerings: [
      { id: 'tt-1', item: 'Hương, hoa tươi, đèn nến' },
      { id: 'tt-2', item: 'Bánh Trung Thu (bánh nướng, bánh dẻo)' },
      { id: 'tt-3', item: 'Mâm ngũ quả mùa thu (bưởi, hồng, na, chuối, thanh long)' },
      { id: 'tt-4', item: 'Trà sen hoặc trà nhài, nước sạch' },
      { id: 'tt-5', item: 'Cốms, xôi chè (tùy phong tục địa phương)' },
    ],
    notes: [
      'Sau khi cúng gia tiên xong có thể bày mâm cỗ trông trăng cho trẻ nhỏ phá cỗ.',
      'Ưu tiên trái cây tươi theo mùa, sắp xếp gọn gàng đẹp mắt.',
    ],
    prayer: `Nam mô A Di Đà Phật! (3 lần)

Con kính lạy Hoàng Thiên Hậu Thổ chư vị Tôn thần.
Con kính lạy ngài Bản cảnh Thành hoàng, ngài Bản xứ Thổ địa, ngài Đông Trù Tư mệnh Táo phủ Thần quân.
Con kính lạy Tổ tiên nội ngoại họ...

Hôm nay là ngày Rằm tháng Tám năm... (Âm lịch)
Tín chủ con là: ..., ngụ tại: ...

Nhân tiết Trung Thu trăng tròn sáng tỏ, tín chủ chúng con thành tâm sắm sửa hương hoa, bánh trái, trà quả dâng lên trước án. Kính mời chư vị Tôn thần và Gia tiên về chứng giám lòng thành, thụ hưởng lễ vật.
Cầu xin gia đạo sum vầy, con cháu ngoan ngoãn học giỏi, ông bà cha mẹ mạnh khỏe bình an.

Nam mô A Di Đà Phật! (3 lần)`,
  },
  {
    id: 'ram-thang-gieng',
    category: 'COMMON',
    title: 'Văn khấn Rằm tháng Giêng (Tết Nguyên Tiêu)',
    occasion: 'Cúng vào sáng hoặc trưa ngày 15 tháng Giêng Âm lịch.',
    shortDesc: 'Cầu an đầu năm, mong một năm mới thuận hòa và may mắn.',
    offerings: [
      { id: 'rtg-1', item: 'Hương, hoa tươi, trầu cau, rượu, nước sạch' },
      { id: 'rtg-2', item: 'Mâm cỗ chay (cúng Phật) hoặc mâm cỗ mặn (cúng Gia tiên)' },
      { id: 'rtg-3', item: 'Bánh trôi nước hoặc chè trôi nước (cầu trôi chảy, viên mãn)' },
      { id: 'rtg-4', item: 'Trái cây ngũ quả, xôi gấc' },
    ],
    notes: [
      'Nếu cúng cả Phật và Gia tiên, nên tách riêng mâm chay cúng Phật trước.',
      'Nhiều gia đình có tục ăn chè trôi nước cầu mọi việc cả năm hanh thông.',
    ],
    prayer: `Nam mô A Di Đà Phật! (3 lần)

Con kính lạy chín phương Trời, mười phương Chư Phật.
Con kính lạy Hoàng Thiên Hậu Thổ chư vị Tôn thần.
Con kính lạy Tổ tiên nội ngoại họ...

Hôm nay là ngày Rằm tháng Giêng năm... (Âm lịch)
Tín chủ con là: ..., ngụ tại: ...

Nhân tiết Nguyên Tiêu đầu xuân, chúng con thành tâm sửa biện hương hoa, lễ vật dâng lên trước án. Kính mời chư vị Tôn thần, chư vị Hương linh Gia tiên giáng lâm thụ hưởng.
Nguyện cầu quốc thái dân an, gia đình an khang thịnh vượng, sức khỏe dồi dào, tai qua nạn khỏi.

Nam mô A Di Đà Phật! (3 lần)`,
  },
  {
    id: 'ong-cong-ong-tao',
    category: 'TET',
    title: 'Văn khấn Ông Công Ông Táo (23 tháng Chạp)',
    occasion: 'Cúng trước 12 giờ trưa ngày 23 tháng Chạp Âm lịch.',
    shortDesc: 'Lễ tiễn Táo Quân về chầu Ngọc Hoàng và thả cá chép phóng sinh.',
    offerings: [
      { id: 'ot-1', item: '3 con cá chép đỏ sống (để phóng sinh)' },
      { id: 'ot-2', item: 'Bộ mũ áo, hài giấy Táo Quân (2 ông, 1 bà)' },
      { id: 'ot-3', item: 'Mâm cỗ mặn truyền thống (gà luộc, xôi gấc, giò lụa, canh măng...)' },
      { id: 'ot-4', item: 'Hương, hoa cúc, trái cây, trầu cau, rượu trắng' },
    ],
    notes: [
      'Phải hoàn thành lễ cúng trước 12h trưa ngày 23 tháng Chạp.',
      'Khi thả cá chép ra sông hồ, thả nhẹ nhàng sát mặt nước, không thả kèm túi nilon.',
    ],
    prayer: `Nam mô A Di Đà Phật! (3 lần)

Con kính lạy ngài Đông Trù Tư Mệnh Táo Phủ Thần Quân.
Tín chủ con là: ..., ngụ tại: ...

Hôm nay là ngày 23 tháng Chạp năm..., tín chủ con thành tâm sửa biện hương hoa, phẩm vật, xiêm hài áo mũ dâng lên trước án, kính cẩn tiễn ngài lên chầu Thiên đình.
Cúi xin Tôn thần tấu trình điều lành, giấu điều dữ, phù hộ độ trì cho toàn gia chúng con năm mới sức khỏe dồi dào, gia đạo an khang, công việc thuận lợi.

Nam mô A Di Đà Phật! (3 lần)`,
  },
  {
    id: 'giao-thua-trong-nha',
    category: 'TET',
    title: 'Văn khấn Giao thừa trong nhà',
    occasion: 'Cúng vào thời khắc chuyển giao năm mới (23h30–00h30 đêm 30/29 Tết).',
    shortDesc: 'Lễ Trừ Tịch mời Gia tiên và Thổ Công đón năm mới cùng con cháu.',
    offerings: [
      { id: 'gt-1', item: 'Bánh chưng (hoặc bánh tét), giò chả, xôi gấc' },
      { id: 'gt-2', item: 'Gà trống luộc ngậm hoa hồng' },
      { id: 'gt-3', item: 'Mâm ngũ quả ngày Tết, mứt Tết, bánh kẹo' },
      { id: 'gt-4', item: 'Hương, đèn nến, hoa tươi, rượu, trà, trầu cau' },
    ],
    notes: [
      'Cúng lễ Giao thừa ngoài trời trước rồi mới vào làm lễ trong nhà.',
      'Giữ không khí ấm áp, nói lời hay ý đẹp trong giờ phút đầu năm.',
    ],
    prayer: `Nam mô A Di Đà Phật! (3 lần)

Con kính lạy Hoàng Thiên Hậu Thổ chư vị Tôn thần.
Con kính lạy ngài Bản gia Thổ Địa Long Mạch, ngài Đông Trù Tư Mệnh Táo Phủ Thần Quân.
Con kính lạy Cao Tằng Tổ Khảo, Cao Tằng Tổ Tỷ, Bá Thúc Huynh Đệ và chư vị Hương linh gia tộc họ...

Nay phút Giao thừa vừa điểm, năm cũ qua đi, năm mới đã tới. Tín chủ con là: ..., ngụ tại: ..., thành tâm sắm sửa lễ vật dâng lên trước án.
Kính mời chư vị Tôn thần và Gia tiên về đón xuân cùng con cháu, phù hộ cho đại gia đình năm mới bình an, hạnh phúc, thuận hòa và hưng thịnh.

Nam mô A Di Đà Phật! (3 lần)`,
  },
  {
    id: 'tet-mung-1',
    category: 'TET',
    title: 'Văn khấn Mùng 1 Tết Nguyên Đán',
    occasion: 'Cúng vào sáng Mùng 1 tháng Giêng Âm lịch.',
    shortDesc: 'Cúng đầu năm mới cầu sức khỏe, bình an và phúc lộc cho cả gia đình.',
    offerings: [
      { id: 'm1t-1', item: 'Mâm cơm ngày Tết (bánh chưng, gà luộc, nem rán, canh bóng/măng)' },
      { id: 'm1t-2', item: 'Hoa đào / hoa mai / hoa cúc tươi' },
      { id: 'm1t-3', item: 'Mâm ngũ quả, bánh kẹo, trà ngon, rượu nếp' },
    ],
    notes: [
      'Thắp đèn nến trang nghiêm, cả nhà sum vầy chúc Tết ông bà cha mẹ sau khi làm lễ.',
    ],
    prayer: `Nam mô A Di Đà Phật! (3 lần)

Con kính lạy chín phương Trời, mười phương Chư Phật.
Con kính lạy Đức Đương Lai Hạ Sinh Di Lặc Tôn Phật.
Con kính lạy Hoàng Thiên Hậu Thổ chư vị Tôn thần, Tổ tiên nội ngoại họ...

Hôm nay là ngày Mùng 1 tháng Giêng năm..., ngày đầu xuân năm mới.
Tín chủ con là: ..., ngụ tại: ...

Chúng con thành tâm dâng hương hoa trà quả, mâm cơm đầu xuân kính mời Tổ tiên và chư vị Tôn thần giáng lâm thụ hưởng. Cầu xin năm mới mưa thuận gió hòa, gia đình hòa thuận, người già khỏe mạnh, trẻ nhỏ chăm ngoan, mọi sự hanh thông.

Nam mô A Di Đà Phật! (3 lần)`,
  },
  {
    id: 'via-than-tai',
    category: 'FORTUNE',
    title: 'Văn khấn ngày Vía Thần Tài (Mùng 10 tháng Giêng)',
    occasion: 'Cúng Thần Tài – Thổ Địa vào sáng ngày 10 tháng Giêng Âm lịch.',
    shortDesc: 'Cầu tài lộc, công việc kinh doanh thuận buồm xuôi gió suốt năm.',
    offerings: [
      { id: 'vtt-1', item: 'Bộ tam sên (thịt ba chỉ luộc, trứng luộc, tôm/cua luộc)' },
      { id: 'vtt-2', item: 'Cá lóc nướng nguyên con (theo phong tục miền Nam)' },
      { id: 'vtt-3', item: 'Hoa cúc vàng hoặc hoa đồng tiền, đĩa ngũ quả' },
      { id: 'vtt-4', item: '5 chén nước, rượu trắng, gạo, muối, vàng mã' },
    ],
    notes: [
      'Lau rửa sạch sẽ tượng Thần Tài – Thổ Địa bằng nước ấm pha lá bưởi trước khi cúng.',
      'Giữ không gian cửa hàng/nhà cửa sáng sủa, thoáng đãng.',
    ],
    prayer: `Nam mô A Di Đà Phật! (3 lần)

Con kính lạy ngài Tiền chủ Hậu chủ, ngài Đông Trù Tư mệnh Táo phủ Thần quân.
Con kính lạy ngài Tài Bạch Tinh Quân, ngài Bản gia Thổ Địa Long Mạch Tôn thần.

Hôm nay là ngày mùng 10 tháng Giêng năm...
Tín chủ con là: ..., ngụ tại: ...

Thành tâm sửa biện hương hoa, lễ vật, kim ngân trà quả dâng lên trước án. Kính mời ngài Thần Tài – Thổ Địa giáng lâm thụ hưởng, phù hộ cho gia chủ buôn may bán đắt, công việc hanh thông, tài lộc vượng tiến, gia đạo bình an.

Nam mô A Di Đà Phật! (3 lần)`,
  },
  {
    id: 'khai-truong',
    category: 'FORTUNE',
    title: 'Văn khấn Thần Tài - Thổ Địa ngày khai trương',
    occasion: 'Cúng vào ngày khai trương cửa hàng, công ty, xưởng sản xuất hoặc mở hàng đầu năm.',
    shortDesc: 'Trình báo Thổ Địa địa phương và cầu khởi đầu hồng phát.',
    offerings: [
      { id: 'kt-1', item: 'Gà trống luộc nguyên con (hoặc heo quay tùy quy mô)' },
      { id: 'kt-2', item: 'Xôi gấc hoặc xôi đậu xanh' },
      { id: 'kt-3', item: 'Hoa tươi, trái cây ngũ quả' },
      { id: 'kt-4', item: 'Trầu cau, rượu trắng, trà' },
      { id: 'kt-5', item: 'Gạo, muối, nhang, một cặp đèn (nến)' },
      { id: 'kt-6', item: 'Vàng mã, giấy tiền, bánh kẹo' },
    ],
    notes: [
      'Chọn ngày giờ khai trương hợp tuổi/mệnh gia chủ trước khi tổ chức.',
      'Mâm cúng đặt trước cửa hàng, quay mặt ra lối ra vào chính nếu có thể.',
      'Giữ không khí vui vẻ, trang trọng; tránh cãi vã, làm đổ vỡ trong ngày khai trương.',
    ],
    prayer: `Nam mô A Di Đà Phật! (3 lần)

Con kính lạy Quan Đương niên Hành khiển, các ngài Bản cảnh Thành hoàng, Bản xứ Thổ địa, Phúc đức Chính thần.
Tín chủ con là: ..., địa chỉ kinh doanh tại: ...

Hôm nay là ngày lành tháng tốt, tín chủ con thành tâm sửa biện lễ vật, hương hoa trà quả dâng lên chư vị Tôn thần, kính cáo khai trương cửa hàng/công ty...
Cúi xin các ngài chứng giám lòng thành, phù hộ độ trì cho việc kinh doanh được thuận buồm xuôi gió, khách hàng tấp nập, phát tài phát lộc, nhân hòa vật thịnh.

Nam mô A Di Đà Phật! (3 lần)`,
  },
  {
    id: 'nhap-trach',
    category: 'HOME_FAMILY',
    title: 'Văn khấn nhập trạch (về nhà mới)',
    occasion: 'Đọc khi dọn vào nhà mới — khấn Thần linh Thổ địa và Gia tiên.',
    shortDesc: 'Xin phép chư vị Tôn thần cho gia đình nhập trạch, an cư lạc nghiệp.',
    offerings: [
      { id: 'nt-1', item: 'Mâm ngũ quả, hoa tươi (hoa cúc, hoa lay ơn)' },
      { id: 'nt-2', item: 'Hương, đèn nến, 3 miếng trầu cau, rượu, trà' },
      { id: 'nt-3', item: 'Gạo, muối, nước sạch (mang vào nhà mới lấy may)' },
      { id: 'nt-4', item: 'Xôi gà hoặc mâm cơm cúng mặn/chay trang trọng' },
    ],
    notes: [
      'Gia chủ tự tay mang bếp lửa (hoặc ấm đun nước), gạo muối và bài vị/bát hương vào nhà trước.',
      'Đun một ấm nước sôi và mở đèn sáng trong nhà mới để tăng dương khí.',
    ],
    prayer: `Nam mô A Di Đà Phật! (3 lần)

Con kính lạy Hoàng Thiên Hậu Thổ chư vị Tôn thần.
Con kính lạy ngài Bản xứ Thổ Địa Long Mạch, ngài Tiền chủ Hậu chủ tại địa chỉ mới: ...
Tín chủ con là: ... cùng toàn thể gia quyến.

Hôm nay ngày lành tháng tốt, gia đình chúng con chuyển về ngôi nhà mới. Thành tâm sắm sửa hương hoa lễ vật kính cáo chư vị Tôn thần cho phép chúng con được nhập trạch an cư.
Cúi xin phù hộ độ trì cho gia đạo bình an, sức khỏe dồi dào, làm ăn tấn tới, vạn sự cát tường.

Nam mô A Di Đà Phật! (3 lần)`,
  },
  {
    id: 'vu-lan',
    category: 'HOME_FAMILY',
    title: 'Văn khấn Lễ Vu Lan (Rằm tháng 7)',
    occasion: 'Cúng Gia tiên báo hiếu vào ngày Rằm tháng 7 Âm lịch.',
    shortDesc: 'Bày tỏ lòng hiếu kính với cha mẹ và tưởng nhớ tổ tiên đã khuất.',
    offerings: [
      { id: 'vl-1', item: 'Mâm cơm chay hoặc mặn cúng Gia tiên' },
      { id: 'vl-2', item: 'Hoa tươi, mâm ngũ quả, trà sen, nước sạch' },
      { id: 'vl-3', item: 'Hương, đèn nến, trầu cau, xôi chè' },
    ],
    notes: [
      'Nên làm việc thiện, phóng sinh hoặc nấu bữa cơm sum họp cùng cha mẹ trong mùa Vu Lan.',
    ],
    prayer: `Nam mô A Di Đà Phật! (3 lần)

Con kính lạy mười phương Chư Phật, Đức Đại Hiếu Mục Kiền Liên Bồ Tát.
Con kính lạy Tổ tiên nội ngoại, hương linh cha mẹ, ông bà đã khuất thuộc dòng họ...

Hôm nay là ngày Rằm tháng Bảy, tiết Vu Lan báo hiếu.
Tín chủ con là: ..., ngụ tại: ...

Thành tâm sửa biện lễ vật, hương hoa trà quả dâng lên trước án, tưởng nhớ công ơn sinh thành dưỡng dục sâu dày của ông bà cha mẹ. Nguyện cầu cho hương linh tiên tổ được siêu thoát an lành, cha mẹ hiện tiền tăng long phúc thọ, con cháu hiếu thảo sum vầy.

Nam mô A Di Đà Phật! (3 lần)`,
  },
  {
    id: 'tet-doan-ngo',
    category: 'HOME_FAMILY',
    title: 'Văn khấn Tết Đoan Ngọ (5/5 Âm lịch)',
    occasion: 'Cúng vào buổi sáng hoặc giờ Ngọ (11h–13h) ngày 5/5 Âm lịch.',
    shortDesc: 'Dâng lễ vật mùa hạ cầu sức khỏe và bình an cho cả nhà.',
    offerings: [
      { id: 'dn-1', item: 'Cơm rượu nếp cái hoa vàng hoặc rượu nếp cẩm' },
      { id: 'dn-2', item: 'Bánh tro (bánh gio), chè hạt sen' },
      { id: 'dn-3', item: 'Trái cây mùa hạ (mận, vải, dưa hấu)' },
      { id: 'dn-4', item: 'Hương, hoa tươi, nước sạch' },
    ],
    notes: [
      'Thường cúng trước hoặc đúng giờ Ngọ (11h–13h) ngày mùng 5/5 Âm lịch.',
    ],
    prayer: `Nam mô A Di Đà Phật! (3 lần)

Con kính lạy Hoàng Thiên Hậu Thổ chư vị Tôn thần, Tổ tiên nội ngoại họ...
Hôm nay là ngày mùng 5 tháng 5 Âm lịch, tiết Đoan Ngọ.
Tín chủ con là: ..., ngụ tại: ...

Chúng con thành tâm sửa biện cơm rượu nếp, bánh trái mùa hạ cùng hương hoa dâng lên trước án. Kính mời chư vị Tôn thần và Gia tiên thụ hưởng, phù hộ cho gia đình mạnh khỏe, trừ bệnh tiêu tai, mùa màng thuận lợi, gia đạo an vui.

Nam mô A Di Đà Phật! (3 lần)`,
  },
];

export function findRitualById(id: string): RitualGuide | undefined {
  return RITUALS_CATALOG.find(item => item.id === id);
}
