-- phpMyAdmin SQL Dump
-- version 5.1.1deb5ubuntu1
-- https://www.phpmyadmin.net/
--
-- Host: localhost:3306
-- Generation Time: Jul 26, 2026 at 11:35 AM
-- Server version: 8.0.46-0ubuntu0.22.04.3
-- PHP Version: 8.4.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `kolel`
--

-- --------------------------------------------------------

--
-- Table structure for table `attendance_events`
--

CREATE TABLE `attendance_events` (
  `id` int NOT NULL,
  `session_id` int NOT NULL,
  `event_type` enum('entry','exit') COLLATE utf8mb4_unicode_ci NOT NULL,
  `event_time` datetime NOT NULL,
  `source_method` enum('phone','manual','auto') COLLATE utf8mb4_unicode_ci NOT NULL,
  `authorized_phone_id` int DEFAULT NULL,
  `note` text COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` int DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `attendance_ones`
--

CREATE TABLE `attendance_ones` (
  `id` int NOT NULL,
  `avreich_id` int NOT NULL,
  `seder_id` int NOT NULL,
  `ones_date` date NOT NULL,
  `ones_type` enum('regular','partial') COLLATE utf8mb4_general_ci NOT NULL,
  `absent_from` time NOT NULL,
  `absent_to` time NOT NULL,
  `reason` text CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci,
  `status` enum('pending','approved','rejected') COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'pending',
  `form_submitted` tinyint(1) NOT NULL DEFAULT '0',
  `reviewed_by` int DEFAULT NULL,
  `reviewed_at` timestamp NULL DEFAULT NULL,
  `source_method` enum('phone','manual') COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'manual',
  `authorized_phone_id` int DEFAULT NULL,
  `reported_by` int DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` int DEFAULT NULL
) ;

-- --------------------------------------------------------

--
-- Table structure for table `attendance_ones_backup_20260707`
--

CREATE TABLE `attendance_ones_backup_20260707` (
  `id` int NOT NULL DEFAULT '0',
  `avreich_id` int NOT NULL,
  `seder_id` int NOT NULL,
  `ones_date` date NOT NULL,
  `ones_type` enum('regular','partial') CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `absent_from` time NOT NULL,
  `absent_to` time NOT NULL,
  `reason` varchar(250) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `status` enum('pending','approved','rejected') CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'pending',
  `form_submitted` tinyint(1) NOT NULL DEFAULT '0',
  `reviewed_by` int DEFAULT NULL,
  `reviewed_at` timestamp NULL DEFAULT NULL,
  `source_method` enum('phone','manual') CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'manual',
  `authorized_phone_id` int DEFAULT NULL,
  `reported_by` int DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` int DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `attendance_sessions`
--

CREATE TABLE `attendance_sessions` (
  `id` int NOT NULL,
  `avreich_id` int NOT NULL,
  `seder_id` int NOT NULL,
  `session_date` date NOT NULL,
  `status` enum('open','closed') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'open',
  `note` text COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` int DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `authorized_phones`
--

CREATE TABLE `authorized_phones` (
  `id` int NOT NULL,
  `phone` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_by` int DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` int DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `avreichim`
--

CREATE TABLE `avreichim` (
  `id` int NOT NULL,
  `personal_code` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `first_name` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `last_name` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `id_number` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `phone` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `phone_2` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `email` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `city` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `street` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `house_number` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `note` varchar(250) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` int DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `avreich_active_periods`
--

CREATE TABLE `avreich_active_periods` (
  `id` int NOT NULL,
  `avreich_id` int NOT NULL,
  `valid_from` date NOT NULL,
  `valid_to` date DEFAULT NULL,
  `deactivated_by` int DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `avreich_bonus_reports`
--

CREATE TABLE `avreich_bonus_reports` (
  `id` int NOT NULL,
  `avreich_id` int NOT NULL,
  `session_id` int DEFAULT NULL,
  `bonus_type_id` int NOT NULL,
  `seder_id` int DEFAULT NULL,
  `value` varchar(50) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `report_date` date NOT NULL,
  `period_year` smallint NOT NULL DEFAULT '0',
  `period_month` tinyint NOT NULL DEFAULT '0',
  `period_day` tinyint NOT NULL DEFAULT '0',
  `period_week` tinyint NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` int DEFAULT NULL,
  `seder_key` int GENERATED ALWAYS AS (coalesce(`seder_id`,0)) VIRTUAL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `avreich_bonus_reports_bak_20260706`
--

CREATE TABLE `avreich_bonus_reports_bak_20260706` (
  `id` int NOT NULL DEFAULT '0',
  `avreich_id` int NOT NULL,
  `session_id` int DEFAULT NULL,
  `bonus_type_id` int NOT NULL,
  `seder_id` int DEFAULT NULL,
  `value` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `report_date` date NOT NULL,
  `period_year` smallint NOT NULL DEFAULT '0',
  `period_month` tinyint NOT NULL DEFAULT '0',
  `period_day` tinyint NOT NULL DEFAULT '0',
  `period_week` tinyint NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` int DEFAULT NULL,
  `seder_key` int DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `avreich_sedarim`
--

CREATE TABLE `avreich_sedarim` (
  `id` int NOT NULL,
  `avreich_id` int NOT NULL,
  `seder_id` int NOT NULL,
  `valid_from` date NOT NULL DEFAULT '2020-01-01',
  `valid_to` date DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` int DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `bonus_types`
--

CREATE TABLE `bonus_types` (
  `id` int NOT NULL,
  `code` varchar(50) COLLATE utf8mb4_general_ci NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_general_ci NOT NULL,
  `description` varchar(250) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `frequency` enum('daily','weekly','monthly','one_time') COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'daily',
  `scope` enum('per_avreich','per_seder') COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'per_avreich',
  `value_type` enum('boolean','select') COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'boolean',
  `display_order` int NOT NULL DEFAULT '100',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` int DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `bonus_type_options`
--

CREATE TABLE `bonus_type_options` (
  `id` int NOT NULL,
  `bonus_type_id` int NOT NULL,
  `value` varchar(50) COLLATE utf8mb4_general_ci NOT NULL,
  `label` varchar(100) COLLATE utf8mb4_general_ci NOT NULL,
  `display_order` int NOT NULL DEFAULT '0',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `calendar_day_overrides`
--

CREATE TABLE `calendar_day_overrides` (
  `id` int NOT NULL,
  `date` date NOT NULL,
  `day_type` enum('no_learning','learning') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `reason` varchar(250) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` int DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `calendar_periods`
--

CREATE TABLE `calendar_periods` (
  `id` int NOT NULL,
  `name` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `period_type` enum('zman','bein_hazmanim') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `start_date` date NOT NULL,
  `end_date` date NOT NULL,
  `note` varchar(250) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` int DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `calendar_seder_overrides`
--

CREATE TABLE `calendar_seder_overrides` (
  `id` int NOT NULL,
  `date` date NOT NULL,
  `seder_id` int NOT NULL,
  `is_canceled` tinyint(1) NOT NULL DEFAULT '0',
  `start_time` time DEFAULT NULL,
  `end_time` time DEFAULT NULL,
  `note` varchar(250) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` int DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `phone_authorization_grants`
--

CREATE TABLE `phone_authorization_grants` (
  `id` int NOT NULL,
  `phone_id` int NOT NULL,
  `valid_from` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `expires_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` int DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `reminder_schedule`
--

CREATE TABLE `reminder_schedule` (
  `id` int NOT NULL,
  `stream_id` int NOT NULL,
  `effective_from` date NOT NULL,
  `reminder_day` tinyint NOT NULL,
  `period_target` enum('current','previous') COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'current',
  `note` varchar(250) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `updated_by` int DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `reminder_streams`
--

CREATE TABLE `reminder_streams` (
  `id` int NOT NULL,
  `stream_kind` enum('ones','bonus') COLLATE utf8mb4_general_ci NOT NULL,
  `bonus_type_id` int DEFAULT NULL,
  `enabled` tinyint(1) NOT NULL DEFAULT '1',
  `bonus_key` int GENERATED ALWAYS AS (coalesce(`bonus_type_id`,0)) STORED,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `sedarim`
--

CREATE TABLE `sedarim` (
  `id` int NOT NULL,
  `name` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `start_time` time NOT NULL,
  `end_time` time NOT NULL,
  `description` varchar(250) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` int DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `seder_activity_patterns`
--

CREATE TABLE `seder_activity_patterns` (
  `id` int NOT NULL,
  `seder_id` int NOT NULL,
  `effective_from` date NOT NULL,
  `sun` tinyint(1) NOT NULL DEFAULT '0',
  `mon` tinyint(1) NOT NULL DEFAULT '0',
  `tue` tinyint(1) NOT NULL DEFAULT '0',
  `wed` tinyint(1) NOT NULL DEFAULT '0',
  `thu` tinyint(1) NOT NULL DEFAULT '0',
  `fri` tinyint(1) NOT NULL DEFAULT '0',
  `sat` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` int DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `seder_bonus_types`
--

CREATE TABLE `seder_bonus_types` (
  `id` int NOT NULL,
  `seder_id` int NOT NULL,
  `bonus_type_id` int NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` int DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `seder_policies`
--

CREATE TABLE `seder_policies` (
  `id` int NOT NULL,
  `seder_id` int NOT NULL,
  `phone_window_before_minutes` int NOT NULL DEFAULT '30',
  `phone_window_after_minutes` int NOT NULL DEFAULT '30',
  `auto_exit_offset_minutes` int NOT NULL DEFAULT '90',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` int DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int NOT NULL,
  `first_name` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `last_name` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `phone` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role` enum('admin','user') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'user',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` int DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Indexes for dumped tables
--

--
-- Indexes for table `attendance_events`
--
ALTER TABLE `attendance_events`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_event_session_time` (`session_id`,`event_time`),
  ADD KEY `fk_attendance_events_authorized_phone` (`authorized_phone_id`),
  ADD KEY `fk_attendance_events_updated_by` (`updated_by`);

--
-- Indexes for table `attendance_ones`
--
ALTER TABLE `attendance_ones`
  ADD PRIMARY KEY (`id`),
  ADD KEY `ix_ones_lookup` (`avreich_id`,`seder_id`,`ones_date`),
  ADD KEY `ix_ones_date` (`ones_date`),
  ADD KEY `ix_ones_open_form` (`form_submitted`,`ones_date`),
  ADD KEY `fk_ones_seder` (`seder_id`),
  ADD KEY `fk_ones_phone` (`authorized_phone_id`),
  ADD KEY `fk_ones_reported_by` (`reported_by`),
  ADD KEY `fk_ones_reviewed_by` (`reviewed_by`),
  ADD KEY `fk_ones_updated_by` (`updated_by`);

--
-- Indexes for table `attendance_sessions`
--
ALTER TABLE `attendance_sessions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_attendance_session_per_day` (`avreich_id`,`seder_id`,`session_date`),
  ADD KEY `fk_attendance_sessions_seder` (`seder_id`),
  ADD KEY `fk_attendance_sessions_updated_by` (`updated_by`);

--
-- Indexes for table `authorized_phones`
--
ALTER TABLE `authorized_phones`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_authorized_phones_phone` (`phone`),
  ADD KEY `fk_authorized_phones_updated_by` (`updated_by`),
  ADD KEY `fk_authorized_phones_created_by` (`created_by`);

--
-- Indexes for table `avreichim`
--
ALTER TABLE `avreichim`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_avreichim_personal_code` (`personal_code`),
  ADD UNIQUE KEY `uq_avreichim_id_number` (`id_number`),
  ADD KEY `fk_avreichim_updated_by` (`updated_by`);

--
-- Indexes for table `avreich_active_periods`
--
ALTER TABLE `avreich_active_periods`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_avreich_period` (`avreich_id`,`valid_from`),
  ADD KEY `idx_avreich_active_lookup` (`avreich_id`,`valid_from`,`valid_to`),
  ADD KEY `fk_aap_deactivated_by` (`deactivated_by`);

--
-- Indexes for table `avreich_bonus_reports`
--
ALTER TABLE `avreich_bonus_reports`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_bonus_report` (`avreich_id`,`bonus_type_id`,`seder_key`,`period_year`,`period_month`,`period_day`,`period_week`),
  ADD KEY `ix_bonus_reports_daily` (`avreich_id`,`bonus_type_id`,`report_date`),
  ADD KEY `fk_bonus_reports_type` (`bonus_type_id`),
  ADD KEY `fk_bonus_reports_updated_by` (`updated_by`),
  ADD KEY `fk_bonus_reports_seder` (`seder_id`),
  ADD KEY `ix_bonus_reports_session` (`session_id`);

--
-- Indexes for table `avreich_sedarim`
--
ALTER TABLE `avreich_sedarim`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_avreich_seder_period` (`avreich_id`,`seder_id`,`valid_from`),
  ADD KEY `fk_avreich_sedarim_seder` (`seder_id`),
  ADD KEY `fk_avreich_sedarim_updated_by` (`updated_by`);

--
-- Indexes for table `bonus_types`
--
ALTER TABLE `bonus_types`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_bonus_types_code` (`code`),
  ADD KEY `fk_bonus_types_updated_by` (`updated_by`);

--
-- Indexes for table `bonus_type_options`
--
ALTER TABLE `bonus_type_options`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_option_per_type` (`bonus_type_id`,`value`);

--
-- Indexes for table `calendar_day_overrides`
--
ALTER TABLE `calendar_day_overrides`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_day_override_date` (`date`),
  ADD KEY `fk_day_override_updated_by` (`updated_by`);

--
-- Indexes for table `calendar_periods`
--
ALTER TABLE `calendar_periods`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_calendar_periods_range` (`start_date`,`end_date`),
  ADD KEY `fk_calendar_periods_updated_by` (`updated_by`);

--
-- Indexes for table `calendar_seder_overrides`
--
ALTER TABLE `calendar_seder_overrides`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_seder_override_date` (`date`,`seder_id`),
  ADD KEY `fk_seder_override_updated_by` (`updated_by`),
  ADD KEY `fk_override_seder` (`seder_id`);

--
-- Indexes for table `phone_authorization_grants`
--
ALTER TABLE `phone_authorization_grants`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_grants_phone_id` (`phone_id`),
  ADD KEY `idx_grants_expires_at` (`expires_at`),
  ADD KEY `fk_grants_created_by` (`created_by`);

--
-- Indexes for table `reminder_schedule`
--
ALTER TABLE `reminder_schedule`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_schedule_effective` (`stream_id`,`effective_from`),
  ADD KEY `fk_reminder_schedule_user` (`updated_by`);

--
-- Indexes for table `reminder_streams`
--
ALTER TABLE `reminder_streams`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_reminder_stream` (`stream_kind`,`bonus_key`),
  ADD KEY `fk_reminder_streams_bonus` (`bonus_type_id`);

--
-- Indexes for table `sedarim`
--
ALTER TABLE `sedarim`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_sedarim_name` (`name`),
  ADD KEY `fk_sedarim_updated_by` (`updated_by`),
  ADD KEY `id` (`id`,`is_active`);

--
-- Indexes for table `seder_activity_patterns`
--
ALTER TABLE `seder_activity_patterns`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_seder_pattern_from` (`seder_id`,`effective_from`),
  ADD KEY `fk_pattern_updated_by` (`updated_by`);

--
-- Indexes for table `seder_bonus_types`
--
ALTER TABLE `seder_bonus_types`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_seder_bonus` (`seder_id`,`bonus_type_id`),
  ADD KEY `fk_seder_bonus_types_bonus` (`bonus_type_id`),
  ADD KEY `fk_seder_bonus_types_updated_by` (`updated_by`);

--
-- Indexes for table `seder_policies`
--
ALTER TABLE `seder_policies`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_seder_policies_seder_id` (`seder_id`),
  ADD KEY `fk_seder_policies_updated_by` (`updated_by`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_users_email` (`email`),
  ADD UNIQUE KEY `uq_users_phone` (`phone`),
  ADD KEY `fk_users_updated_by` (`updated_by`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `attendance_events`
--
ALTER TABLE `attendance_events`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `attendance_ones`
--
ALTER TABLE `attendance_ones`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `attendance_sessions`
--
ALTER TABLE `attendance_sessions`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `authorized_phones`
--
ALTER TABLE `authorized_phones`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `avreichim`
--
ALTER TABLE `avreichim`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `avreich_active_periods`
--
ALTER TABLE `avreich_active_periods`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `avreich_bonus_reports`
--
ALTER TABLE `avreich_bonus_reports`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `avreich_sedarim`
--
ALTER TABLE `avreich_sedarim`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `bonus_types`
--
ALTER TABLE `bonus_types`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `bonus_type_options`
--
ALTER TABLE `bonus_type_options`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `calendar_day_overrides`
--
ALTER TABLE `calendar_day_overrides`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `calendar_periods`
--
ALTER TABLE `calendar_periods`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `calendar_seder_overrides`
--
ALTER TABLE `calendar_seder_overrides`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `phone_authorization_grants`
--
ALTER TABLE `phone_authorization_grants`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `reminder_schedule`
--
ALTER TABLE `reminder_schedule`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `reminder_streams`
--
ALTER TABLE `reminder_streams`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `sedarim`
--
ALTER TABLE `sedarim`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `seder_activity_patterns`
--
ALTER TABLE `seder_activity_patterns`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `seder_bonus_types`
--
ALTER TABLE `seder_bonus_types`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `seder_policies`
--
ALTER TABLE `seder_policies`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `attendance_events`
--
ALTER TABLE `attendance_events`
  ADD CONSTRAINT `fk_attendance_events_authorized_phone` FOREIGN KEY (`authorized_phone_id`) REFERENCES `authorized_phones` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_attendance_events_session` FOREIGN KEY (`session_id`) REFERENCES `attendance_sessions` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_attendance_events_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `attendance_ones`
--
ALTER TABLE `attendance_ones`
  ADD CONSTRAINT `fk_ones_avreich` FOREIGN KEY (`avreich_id`) REFERENCES `avreichim` (`id`) ON DELETE RESTRICT,
  ADD CONSTRAINT `fk_ones_phone` FOREIGN KEY (`authorized_phone_id`) REFERENCES `authorized_phones` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_ones_reported_by` FOREIGN KEY (`reported_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_ones_reviewed_by` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_ones_seder` FOREIGN KEY (`seder_id`) REFERENCES `sedarim` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_ones_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `attendance_sessions`
--
ALTER TABLE `attendance_sessions`
  ADD CONSTRAINT `fk_attendance_sessions_avreich` FOREIGN KEY (`avreich_id`) REFERENCES `avreichim` (`id`) ON DELETE RESTRICT,
  ADD CONSTRAINT `fk_attendance_sessions_seder` FOREIGN KEY (`seder_id`) REFERENCES `sedarim` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_attendance_sessions_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `authorized_phones`
--
ALTER TABLE `authorized_phones`
  ADD CONSTRAINT `fk_authorized_phones_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_authorized_phones_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `avreichim`
--
ALTER TABLE `avreichim`
  ADD CONSTRAINT `fk_avreichim_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `avreich_active_periods`
--
ALTER TABLE `avreich_active_periods`
  ADD CONSTRAINT `fk_aap_avreich` FOREIGN KEY (`avreich_id`) REFERENCES `avreichim` (`id`) ON DELETE RESTRICT,
  ADD CONSTRAINT `fk_aap_deactivated_by` FOREIGN KEY (`deactivated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `avreich_bonus_reports`
--
ALTER TABLE `avreich_bonus_reports`
  ADD CONSTRAINT `fk_bonus_reports_avreich` FOREIGN KEY (`avreich_id`) REFERENCES `avreichim` (`id`) ON DELETE RESTRICT,
  ADD CONSTRAINT `fk_bonus_reports_seder` FOREIGN KEY (`seder_id`) REFERENCES `sedarim` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_bonus_reports_session` FOREIGN KEY (`session_id`) REFERENCES `attendance_sessions` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_bonus_reports_type` FOREIGN KEY (`bonus_type_id`) REFERENCES `bonus_types` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_bonus_reports_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `avreich_sedarim`
--
ALTER TABLE `avreich_sedarim`
  ADD CONSTRAINT `fk_avreich_sedarim_avreich` FOREIGN KEY (`avreich_id`) REFERENCES `avreichim` (`id`) ON DELETE RESTRICT,
  ADD CONSTRAINT `fk_avreich_sedarim_seder` FOREIGN KEY (`seder_id`) REFERENCES `sedarim` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_avreich_sedarim_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `bonus_types`
--
ALTER TABLE `bonus_types`
  ADD CONSTRAINT `fk_bonus_types_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `bonus_type_options`
--
ALTER TABLE `bonus_type_options`
  ADD CONSTRAINT `fk_bonus_options_type` FOREIGN KEY (`bonus_type_id`) REFERENCES `bonus_types` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `calendar_day_overrides`
--
ALTER TABLE `calendar_day_overrides`
  ADD CONSTRAINT `fk_day_override_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `calendar_periods`
--
ALTER TABLE `calendar_periods`
  ADD CONSTRAINT `fk_calendar_periods_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `calendar_seder_overrides`
--
ALTER TABLE `calendar_seder_overrides`
  ADD CONSTRAINT `fk_override_seder` FOREIGN KEY (`seder_id`) REFERENCES `sedarim` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_seder_override_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `phone_authorization_grants`
--
ALTER TABLE `phone_authorization_grants`
  ADD CONSTRAINT `fk_grants_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_grants_phone` FOREIGN KEY (`phone_id`) REFERENCES `authorized_phones` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `reminder_schedule`
--
ALTER TABLE `reminder_schedule`
  ADD CONSTRAINT `fk_reminder_schedule_stream` FOREIGN KEY (`stream_id`) REFERENCES `reminder_streams` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_reminder_schedule_user` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `reminder_streams`
--
ALTER TABLE `reminder_streams`
  ADD CONSTRAINT `fk_reminder_streams_bonus` FOREIGN KEY (`bonus_type_id`) REFERENCES `bonus_types` (`id`) ON DELETE RESTRICT;

--
-- Constraints for table `sedarim`
--
ALTER TABLE `sedarim`
  ADD CONSTRAINT `fk_sedarim_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `seder_activity_patterns`
--
ALTER TABLE `seder_activity_patterns`
  ADD CONSTRAINT `fk_pattern_seder` FOREIGN KEY (`seder_id`) REFERENCES `sedarim` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_pattern_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `seder_bonus_types`
--
ALTER TABLE `seder_bonus_types`
  ADD CONSTRAINT `fk_seder_bonus_types_bonus` FOREIGN KEY (`bonus_type_id`) REFERENCES `bonus_types` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_seder_bonus_types_seder` FOREIGN KEY (`seder_id`) REFERENCES `sedarim` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_seder_bonus_types_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `seder_policies`
--
ALTER TABLE `seder_policies`
  ADD CONSTRAINT `fk_seder_policies_seder` FOREIGN KEY (`seder_id`) REFERENCES `sedarim` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_seder_policies_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `users`
--
ALTER TABLE `users`
  ADD CONSTRAINT `fk_users_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
