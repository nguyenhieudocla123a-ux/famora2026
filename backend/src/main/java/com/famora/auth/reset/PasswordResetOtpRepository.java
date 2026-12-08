package com.famora.auth.reset;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.famora.auth.reset.PasswordResetOtp.Channel;

import jakarta.persistence.LockModeType;

public interface PasswordResetOtpRepository extends JpaRepository<PasswordResetOtp, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<PasswordResetOtp> findFirstByChannelAndDestinationAndConsumedAtIsNullOrderByCreatedAtDesc(
            Channel channel, String destination);

    List<PasswordResetOtp> findByChannelAndDestinationAndConsumedAtIsNull(Channel channel, String destination);

    @Modifying
    @Query("""
            update PasswordResetOtp o set o.consumedAt = :now
            where o.userId = :userId and o.consumedAt is null
            """)
    void invalidateAllForUser(@Param("userId") Long userId, @Param("now") Instant now);
}
