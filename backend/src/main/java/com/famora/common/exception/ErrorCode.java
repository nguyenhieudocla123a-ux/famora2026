package com.famora.common.exception;

import org.springframework.http.HttpStatus;

/** Business error codes returned in the "code" field of every error response. */
public enum ErrorCode {
    VALIDATION_ERROR(HttpStatus.BAD_REQUEST, "Dữ liệu không hợp lệ"),
    PASSWORD_TOO_LONG(HttpStatus.BAD_REQUEST, "Mật khẩu quá dài, hãy dùng mật khẩu ngắn hơn"),
    MALFORMED_REQUEST(HttpStatus.BAD_REQUEST, "Nội dung yêu cầu không đọc được"),
    UNAUTHORIZED(HttpStatus.UNAUTHORIZED, "Bạn cần đăng nhập"),
    INVALID_TOKEN(HttpStatus.UNAUTHORIZED, "Phiên đăng nhập không hợp lệ hoặc đã hết hạn"),
    INVALID_REFRESH_TOKEN(HttpStatus.UNAUTHORIZED, "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại"),
    REFRESH_TOKEN_REUSED(HttpStatus.UNAUTHORIZED, "Phiên đăng nhập đã bị thu hồi vì lý do an toàn, vui lòng đăng nhập lại"),
    INVALID_CREDENTIALS(HttpStatus.UNAUTHORIZED, "Email hoặc mật khẩu không đúng"),
    WRONG_PASSWORD(HttpStatus.BAD_REQUEST, "Mật khẩu hiện tại không đúng"),
    PASSWORD_NOT_SET(HttpStatus.BAD_REQUEST, "Tài khoản này đăng nhập bằng Google và chưa có mật khẩu"),
    INVALID_GOOGLE_TOKEN(HttpStatus.UNAUTHORIZED, "Không xác thực được tài khoản Google, vui lòng thử lại"),
    GOOGLE_EMAIL_UNVERIFIED(HttpStatus.BAD_REQUEST, "Email của tài khoản Google này chưa được xác minh"),
    GOOGLE_SIGN_IN_UNAVAILABLE(HttpStatus.SERVICE_UNAVAILABLE, "Đăng nhập bằng Google hiện chưa bật"),
    ACCOUNT_INACTIVE(HttpStatus.FORBIDDEN, "Tài khoản này đã bị khoá hoặc đã xoá"),
    FORBIDDEN(HttpStatus.FORBIDDEN, "Bạn không có quyền thực hiện thao tác này"),
    NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy"),
    FAMILY_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy gia đình"),
    MEMBER_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy thành viên này trong gia đình"),
    INVITATION_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy mã mời"),
    INVITATION_INVALID(HttpStatus.NOT_FOUND, "Mã mời không đúng, đã hết hạn hoặc đã hết lượt dùng"),
    ALREADY_MEMBER(HttpStatus.CONFLICT, "Bạn đã là thành viên của gia đình này"),
    OWNER_MUST_TRANSFER(HttpStatus.CONFLICT, "Chủ nhà cần chuyển quyền cho người khác trước khi rời gia đình"),
    OWNER_IS_PROTECTED(HttpStatus.CONFLICT, "Không thể đổi vai trò hoặc xoá chủ nhà"),
    NOT_ON_YOURSELF(HttpStatus.CONFLICT, "Không thể thực hiện thao tác này với chính bạn"),
    INVALID_LUNAR_DATE(HttpStatus.BAD_REQUEST, "Ngày âm lịch này không tồn tại"),
    DATE_OUT_OF_RANGE(HttpStatus.BAD_REQUEST, "Chỉ hỗ trợ các năm từ 1901 đến 2099"),
    EVENT_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy sự kiện"),
    EVENT_DATE_REQUIRED(HttpStatus.BAD_REQUEST, "Sự kiện cần có ngày: ngày dương, hoặc ngày và tháng âm"),
    RANGE_TOO_LONG(HttpStatus.BAD_REQUEST, "Khoảng ngày tối đa 400 ngày"),
    VERSION_CONFLICT(HttpStatus.CONFLICT, "Sự kiện vừa được người khác sửa, hãy tải lại rồi thử lại"),
    PERSON_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy người thân này trong gia đình"),
    DEATH_DETAILS_FOR_LIVING(HttpStatus.BAD_REQUEST, "Chỉ nhập ngày mất cho người đã khuất"),
    DEATH_DATES_DISAGREE(HttpStatus.BAD_REQUEST, "Ngày mất dương lịch và âm lịch không khớp nhau"),
    ANNIVERSARY_NEEDS_DATE(HttpStatus.BAD_REQUEST, "Cần ngày mất (âm hoặc dương) để tạo ngày giỗ"),
    MEMBER_ALREADY_LINKED(HttpStatus.CONFLICT, "Thành viên này đã có hồ sơ người thân"),
    INVALID_TREE_RELATION(HttpStatus.BAD_REQUEST, "Quan hệ gia phả không hợp lệ"),
    CONSANGUINEOUS_MARRIAGE(HttpStatus.BAD_REQUEST, "Không thể kết hôn giữa những người có cùng huyết thống trong gia phả"),
    TREE_CYCLE_DETECTED(HttpStatus.BAD_REQUEST, "Quan hệ cha mẹ – con cái bị vòng lặp trong gia phả"),
    NOTIFICATION_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy thông báo"),
    EMAIL_TAKEN(HttpStatus.CONFLICT, "Email này đã được đăng ký"),
    INVALID_PHONE(HttpStatus.BAD_REQUEST, "Số điện thoại chưa đúng định dạng (ví dụ 0912345678)"),
    PHONE_TAKEN(HttpStatus.CONFLICT, "Số điện thoại này đã được liên kết với tài khoản khác"),
    RESET_ACCOUNT_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy tài khoản khớp với thông tin này"),
    INVALID_OR_EXPIRED_OTP(HttpStatus.BAD_REQUEST, "Mã xác thực không đúng hoặc đã hết hạn"),
    OTP_MAX_ATTEMPTS(HttpStatus.BAD_REQUEST, "Bạn đã nhập sai mã xác thực quá 5 lần, mã cũ đã bị huỷ. Vui lòng gửi lại mã mới"),
    OTP_DELIVERY_FAILED(HttpStatus.SERVICE_UNAVAILABLE, "Chưa gửi được mã xác thực, vui lòng thử lại sau"),
    DATA_CONFLICT(HttpStatus.CONFLICT, "Dữ liệu vừa thay đổi đồng thời, vui lòng thử lại"),
    AI_UNAVAILABLE(HttpStatus.SERVICE_UNAVAILABLE, "Trợ lý Famora đang bận, vui lòng thử lại sau"),
    AI_LIMIT_REACHED(HttpStatus.TOO_MANY_REQUESTS, "Bạn đã hỏi Trợ lý nhiều lần trong giờ qua, vui lòng nghỉ một chút rồi hỏi tiếp"),
    KINSHIP_NOT_FOUND(HttpStatus.NOT_FOUND, "Hai người này chưa được nối với nhau trong cây gia phả"),
    TOO_MANY_REQUESTS(HttpStatus.TOO_MANY_REQUESTS, "Bạn thử quá nhiều lần, vui lòng đợi ít phút rồi thử lại"),
    PHOTO_INVALID(HttpStatus.BAD_REQUEST, "Ảnh không hợp lệ, chỉ nhận ảnh JPEG, PNG hoặc WebP"),
    PHOTO_TOO_LARGE(HttpStatus.BAD_REQUEST, "Ảnh quá lớn, tối đa 1 MB"),
    PHOTO_NOT_FOUND(HttpStatus.NOT_FOUND, "Không có ảnh"),
    INTERNAL_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "Có lỗi xảy ra, vui lòng thử lại sau");

    private final HttpStatus status;
    private final String message;

    ErrorCode(HttpStatus status, String message) {
        this.status = status;
        this.message = message;
    }

    public HttpStatus status() {
        return status;
    }

    public String message() {
        return message;
    }
}
