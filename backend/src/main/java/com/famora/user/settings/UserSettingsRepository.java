package com.famora.user.settings;

import org.springframework.data.jpa.repository.JpaRepository;

interface UserSettingsRepository extends JpaRepository<UserSettings, Long> {
}
