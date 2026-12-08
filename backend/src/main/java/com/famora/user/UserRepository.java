package com.famora.user;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface UserRepository extends JpaRepository<User, Long> {

    /** The email must already be normalised (trimmed, lower-case). */
    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    Optional<User> findByPhone(String phone);

    boolean existsByPhone(String phone);

    boolean existsByPhoneAndIdNot(String phone, Long id);

    @Query("select u.id from User u where u.status = com.famora.user.UserStatus.ACTIVE and u.systemRole = com.famora.user.SystemRole.ADMIN")
    List<Long> findActiveAdminIds();
}
