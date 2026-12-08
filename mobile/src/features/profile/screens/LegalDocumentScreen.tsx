import React from 'react';
import { StyleSheet, View } from 'react-native';
import { FileText, ShieldCheck } from 'lucide-react-native';
import { AppText, Card, Divider, Screen } from '../../../shared/ui';
import { APP_VERSION, SUPPORT_EMAIL } from '../../../shared/config/appInfo';
import { iconSize, spacing, usePreferences } from '../../../shared/theme';
import type { RootScreenProps } from '../../../app/navigation/types';

interface Section {
  heading: string;
  body: string;
}

const PRIVACY_VI: Section[] = [
  {
    heading: '1. Dữ liệu chúng tôi thu thập',
    body:
      '• Thông tin tài khoản: họ tên, email, số điện thoại (nếu bạn cung cấp), ngày sinh và ảnh đại diện.\n' +
      '• Dữ liệu gia đình: tên gia đình, danh sách thành viên, cây gia phả và các sự kiện lịch dương/âm do bạn hoặc người thân tạo.\n' +
      '• Quyền thiết bị (chỉ dùng khi bạn thao tác): Camera và Thư viện ảnh để đổi ảnh đại diện/ảnh gia đình; Vị trí (GPS/IP) để hiển thị thời tiết địa phương; Micro để nhập câu hỏi bằng giọng nói cho Trợ lý Famora.',
  },
  {
    heading: '2. Cách dữ liệu được sử dụng',
    body:
      '• Đồng bộ lịch gia đình, lịch cá nhân, ngày giỗ và thông báo nhắc nhở đúng múi giờ.\n' +
      '• Khi bạn dùng Trợ lý Famora, câu hỏi cùng thông tin cây gia phả và lịch 60 ngày tới của gia đình đang xem được gửi qua kết nối mã hoá tới Google Gemini để tạo câu trả lời hoặc bài khấn (không gửi email hay số điện thoại của bạn).\n' +
      '• Famora không bán dữ liệu cá nhân của bạn cho bên thứ ba và không chèn quảng cáo theo dõi.',
  },
  {
    heading: '3. Lưu trữ, bảo mật & quyền của bạn',
    body:
      '• Mật khẩu được băm an toàn bằng BCrypt; phiên đăng nhập lưu bằng Keychain/Keystore bảo mật trên thiết bị.\n' +
      '• Bạn có thể chỉnh sửa thông tin cá nhân bất kỳ lúc nào hoặc xoá vĩnh viễn tài khoản ngay trong mục Hồ sơ → Xoá tài khoản.\n' +
      `• Liên hệ hỗ trợ về quyền riêng tư: ${SUPPORT_EMAIL}.`,
  },
];

const PRIVACY_EN: Section[] = [
  {
    heading: '1. Data We Collect',
    body:
      '• Account info: full name, email address, optional phone number, date of birth, and profile photo.\n' +
      '• Family data: family groups, members, family tree relationships, and solar/lunar calendar events.\n' +
      '• Device permissions (used only on demand): Camera and Photo Library for avatars/family photos; Location for local weather; Microphone for voice input in Famora Assistant.',
  },
  {
    heading: '2. How Your Data Is Used',
    body:
      '• Synchronising shared family calendars, personal calendars, memorial reminders, and notifications.\n' +
      '• When you chat with Famora Assistant, your question along with the active family tree and next 60 days of events is sent over an encrypted connection to Google Gemini (excluding emails and phone numbers).\n' +
      '• Famora never sells personal data or runs third-party ad tracking.',
  },
  {
    heading: '3. Storage, Security & Your Rights',
    body:
      '• Passwords are hashed with BCrypt; refresh tokens stay in secure device storage (Keychain/Keystore).\n' +
      '• You can update your profile anytime or permanently delete your account under Profile → Delete account.\n' +
      `• Privacy inquiries: ${SUPPORT_EMAIL}.`,
  },
];

const TERMS_VI: Section[] = [
  {
    heading: '1. Phạm vi sử dụng',
    body:
      'Famora hỗ trợ gia đình quản lý lịch chung, ngày giỗ, cây gia phả, tra cứu ngày âm/dương và bài khấn truyền thống. Bằng việc tạo tài khoản hoặc sử dụng ứng dụng, bạn đồng ý sử dụng dịch vụ đúng mục đích và tôn trọng quyền riêng tư của các thành viên khác.',
  },
  {
    heading: '2. Tài khoản & nội dung người dùng',
    body:
      '• Bạn chịu trách nhiệm bảo mật thông tin đăng nhập và chỉ chia sẻ mã mời gia đình cho người thân tin cậy.\n' +
      '• Nội dung bạn thêm vào lịch gia đình sẽ hiển thị cho các thành viên đang hoạt động trong gia đình đó; Lịch cá nhân luôn ở chế độ riêng tư chỉ mình bạn xem được.',
  },
  {
    heading: '3. Trợ lý AI & thông tin tham khảo',
    body:
      '• Thông tin giờ hoàng đạo, ngày lễ, văn khấn và gợi ý từ Trợ lý Famora mang tính chất tham khảo văn hoá – truyền thống; bạn nên kiểm tra lại trước khi lưu sự kiện hoặc áp dụng.\n' +
      '• Nếu phát hiện sai sót hoặc sự cố kỹ thuật, vui lòng gửi báo cáo qua mục Góp ý & Báo lỗi.',
  },
  {
    heading: '4. Xoá tài khoản & cập nhật điều khoản',
    body:
      'Bạn có thể ngừng sử dụng hoặc xoá tài khoản bất kỳ lúc nào trong ứng dụng. Điều khoản có thể được cập nhật theo từng phiên bản để phù hợp với tính năng mới và quy định hiện hành.',
  },
];

const TERMS_EN: Section[] = [
  {
    heading: '1. Purpose & Acceptable Use',
    body:
      'Famora helps families coordinate shared calendars, memorials, family trees, lunar dates, and traditional rituals. By using Famora, you agree to use the service respectfully and protect other members’ privacy.',
  },
  {
    heading: '2. Accounts & Shared Content',
    body:
      '• Keep your credentials safe and share family invite codes only with trusted relatives.\n' +
      '• Family calendar events are visible to active members of that family; Personal calendar events stay private to you.',
  },
  {
    heading: '3. AI Assistant & Cultural Content',
    body:
      '• Auspicious hours, ritual guides, and responses from Famora Assistant are provided for cultural reference; please review details before saving.\n' +
      '• Report bugs or inaccurate content anytime via Feedback & Bug Report.',
  },
  {
    heading: '4. Account Deletion & Changes',
    body:
      'You may delete your account at any time inside the app. We may update these terms as Famora evolves across versions.',
  },
];

export function LegalDocumentScreen({ route }: RootScreenProps<'LegalDocument'>) {
  const { doc } = route.params;
  const { language, palette, t } = usePreferences();

  const isPrivacy = doc === 'privacy';
  const sections = isPrivacy
    ? language === 'en'
      ? PRIVACY_EN
      : PRIVACY_VI
    : language === 'en'
      ? TERMS_EN
      : TERMS_VI;
  const Icon = isPrivacy ? ShieldCheck : FileText;

  return (
    <Screen contentStyle={styles.content}>
      <Card style={styles.heroCard}>
        <View style={[styles.iconWrap, { backgroundColor: palette.primarySoft }]}>
          <Icon size={iconSize.lg} color={palette.primary} />
        </View>
        <View style={styles.heroText}>
          <AppText variant="title">{isPrivacy ? t('legalPrivacyTitle') : t('legalTermsTitle')}</AppText>
          <AppText variant="caption" color={palette.textSecondary}>
            {t('legalUpdatedLabel')} · v{APP_VERSION}
          </AppText>
        </View>
      </Card>

      <Card style={styles.bodyCard}>
        {sections.map((sec, idx) => (
          <View key={sec.heading} style={styles.sectionWrap}>
            {idx > 0 && <Divider />}
            <AppText variant="bodyStrong" color={palette.primary}>
              {sec.heading}
            </AppText>
            <AppText variant="body" color={palette.textSecondary} style={styles.bodyText}>
              {sec.body}
            </AppText>
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.md },
  heroCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg },
  iconWrap: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  heroText: { flex: 1, minWidth: 0, gap: 2 },
  bodyCard: { padding: spacing.lg, gap: spacing.md },
  sectionWrap: { gap: spacing.xs + 2 },
  bodyText: { lineHeight: 22 },
});
