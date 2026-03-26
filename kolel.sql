-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Mar 18, 2026 at 12:21 PM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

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
  `id` int(11) NOT NULL,
  `session_id` int(11) NOT NULL,
  `event_type` enum('entry','exit') NOT NULL,
  `event_time` datetime NOT NULL,
  `source_method` enum('phone','manual','auto') NOT NULL,
  `authorized_phone_id` int(11) DEFAULT NULL,
  `note` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `updated_by` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `attendance_sessions`
--

CREATE TABLE `attendance_sessions` (
  `id` int(11) NOT NULL,
  `avreich_id` int(11) NOT NULL,
  `seder_id` int(11) NOT NULL,
  `session_date` date NOT NULL,
  `status` enum('open','closed') NOT NULL DEFAULT 'open',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `updated_by` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `authorized_phones`
--

CREATE TABLE `authorized_phones` (
  `id` int(11) NOT NULL,
  `phone` varchar(20) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `updated_by` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `avreichim`
--

CREATE TABLE `avreichim` (
  `id` int(11) NOT NULL,
  `personal_code` varchar(20) NOT NULL,
  `first_name` varchar(50) NOT NULL,
  `last_name` varchar(50) NOT NULL,
  `id_number` varchar(20) NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `email` varchar(100) DEFAULT NULL,
  `city` varchar(100) DEFAULT NULL,
  `street` varchar(100) DEFAULT NULL,
  `house_number` varchar(10) DEFAULT NULL,
  `note` varchar(250) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `updated_by` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `avreichim`
--

INSERT INTO `avreichim` (`id`, `personal_code`, `first_name`, `last_name`, `id_number`, `phone`, `email`, `city`, `street`, `house_number`, `note`, `is_active`, `created_at`, `updated_at`, `updated_by`) VALUES
(1, '55', '5', '5', '33333333', '', '', '', '', '', NULL, 1, '2026-03-18 11:01:36', '2026-03-18 11:01:36', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `avreich_sedarim`
--

CREATE TABLE `avreich_sedarim` (
  `id` int(11) NOT NULL,
  `avreich_id` int(11) NOT NULL,
  `seder_id` int(11) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `updated_by` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `sedarim`
--

CREATE TABLE `sedarim` (
  `id` int(11) NOT NULL,
  `name` varchar(50) NOT NULL,
  `start_time` time NOT NULL,
  `end_time` time NOT NULL,
  `description` varchar(250) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `updated_by` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `sedarim`
--

INSERT INTO `sedarim` (`id`, `name`, `start_time`, `end_time`, `description`, `is_active`, `created_at`, `updated_at`, `updated_by`) VALUES
(1, 'סדר א׳', '09:00:00', '13:00:00', NULL, 1, '2026-03-18 10:47:23', '2026-03-18 10:47:23', NULL),
(2, 'סדר ב׳', '14:00:00', '17:00:00', NULL, 1, '2026-03-18 10:47:23', '2026-03-18 10:47:23', NULL),
(3, 'סדר ג׳', '20:30:00', '22:30:00', NULL, 1, '2026-03-18 10:47:23', '2026-03-18 10:47:23', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `seder_policies`
--

CREATE TABLE `seder_policies` (
  `id` int(11) NOT NULL,
  `seder_id` int(11) NOT NULL,
  `phone_window_before_minutes` int(11) NOT NULL DEFAULT 30,
  `phone_window_after_minutes` int(11) NOT NULL DEFAULT 30,
  `auto_exit_offset_minutes` int(11) NOT NULL DEFAULT 90,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `updated_by` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `seder_policies`
--

INSERT INTO `seder_policies` (`id`, `seder_id`, `phone_window_before_minutes`, `phone_window_after_minutes`, `auto_exit_offset_minutes`, `is_active`, `created_at`, `updated_at`, `updated_by`) VALUES
(1, 1, 30, 30, 90, 1, '2026-03-18 10:47:23', '2026-03-18 10:47:23', NULL),
(2, 2, 30, 30, 90, 1, '2026-03-18 10:47:23', '2026-03-18 10:47:23', NULL),
(3, 3, 30, 30, 90, 1, '2026-03-18 10:47:23', '2026-03-18 10:47:23', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `first_name` varchar(50) NOT NULL,
  `last_name` varchar(50) NOT NULL,
  `email` varchar(100) NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role` enum('admin','user') NOT NULL DEFAULT 'user',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `updated_by` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `first_name`, `last_name`, `email`, `phone`, `password_hash`, `role`, `created_at`, `updated_at`, `updated_by`) VALUES
(1, 'משה', 'ארנפלד', 'ernfeld@gmail.com', '0533121004', '$2b$10$YKSjVYXt7wDZ5bBXovObSeGB0W6rLCd3G4vBORjp0g6EKtl4zYIGe', 'admin', '2026-03-18 10:50:09', '2026-03-18 10:50:09', NULL);

--
-- Indexes for dumped tables
--

--
-- Indexes for table `attendance_events`
--
ALTER TABLE `attendance_events`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_attendance_events_session` (`session_id`),
  ADD KEY `fk_attendance_events_authorized_phone` (`authorized_phone_id`),
  ADD KEY `fk_attendance_events_updated_by` (`updated_by`);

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
  ADD KEY `fk_authorized_phones_updated_by` (`updated_by`);

--
-- Indexes for table `avreichim`
--
ALTER TABLE `avreichim`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_avreichim_personal_code` (`personal_code`),
  ADD UNIQUE KEY `uq_avreichim_id_number` (`id_number`),
  ADD KEY `fk_avreichim_updated_by` (`updated_by`);

--
-- Indexes for table `avreich_sedarim`
--
ALTER TABLE `avreich_sedarim`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_avreich_seder` (`avreich_id`,`seder_id`),
  ADD KEY `fk_avreich_sedarim_seder` (`seder_id`),
  ADD KEY `fk_avreich_sedarim_updated_by` (`updated_by`);

--
-- Indexes for table `sedarim`
--
ALTER TABLE `sedarim`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_sedarim_name` (`name`),
  ADD KEY `fk_sedarim_updated_by` (`updated_by`);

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
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `attendance_sessions`
--
ALTER TABLE `attendance_sessions`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `authorized_phones`
--
ALTER TABLE `authorized_phones`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `avreichim`
--
ALTER TABLE `avreichim`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `avreich_sedarim`
--
ALTER TABLE `avreich_sedarim`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `sedarim`
--
ALTER TABLE `sedarim`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `seder_policies`
--
ALTER TABLE `seder_policies`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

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
-- Constraints for table `attendance_sessions`
--
ALTER TABLE `attendance_sessions`
  ADD CONSTRAINT `fk_attendance_sessions_avreich` FOREIGN KEY (`avreich_id`) REFERENCES `avreichim` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_attendance_sessions_seder` FOREIGN KEY (`seder_id`) REFERENCES `sedarim` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_attendance_sessions_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `authorized_phones`
--
ALTER TABLE `authorized_phones`
  ADD CONSTRAINT `fk_authorized_phones_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `avreichim`
--
ALTER TABLE `avreichim`
  ADD CONSTRAINT `fk_avreichim_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `avreich_sedarim`
--
ALTER TABLE `avreich_sedarim`
  ADD CONSTRAINT `fk_avreich_sedarim_avreich` FOREIGN KEY (`avreich_id`) REFERENCES `avreichim` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_avreich_sedarim_seder` FOREIGN KEY (`seder_id`) REFERENCES `sedarim` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_avreich_sedarim_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `sedarim`
--
ALTER TABLE `sedarim`
  ADD CONSTRAINT `fk_sedarim_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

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
