-- ==============================================================================
-- FAMILY FUN TOWN - MYSQL DATABASE DUMP (FOR INFINITYFREE / PHPMYADMIN)
-- File Name: database.sql
-- Compatible with MySQL 5.7+, MySQL 8.0, and MariaDB on InfinityFree
-- ==============================================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database Structure for Family Fun Town
--

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE IF NOT EXISTS `users` (
  `id` varchar(64) NOT NULL,
  `username` varchar(255) NOT NULL,
  `email` varchar(255) DEFAULT '',
  `password` varchar(255) NOT NULL,
  `name` varchar(255) NOT NULL,
  `role` varchar(50) NOT NULL DEFAULT 'STAFF',
  `can_sell_tickets` tinyint(1) NOT NULL DEFAULT '1',
  `can_manage_products` tinyint(1) NOT NULL DEFAULT '0',
  `can_cancel_sales` tinyint(1) NOT NULL DEFAULT '0',
  `can_verify_tickets` tinyint(1) NOT NULL DEFAULT '1',
  `can_download_database` tinyint(1) NOT NULL DEFAULT '0',
  `can_manage_users` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

--
-- Dumping data for table `users` (Super Admin Default)
--

INSERT INTO `users` (`id`, `username`, `email`, `password`, `name`, `role`, `can_sell_tickets`, `can_manage_products`, `can_cancel_sales`, `can_verify_tickets`, `can_download_database`, `can_manage_users`) VALUES
('usr_superadmin', 'familyadmin@123', 'familyadmin@123', 'Admin015452#', 'Super Admin Family', 'SUPER_ADMIN', 1, 1, 1, 1, 1, 1)
ON DUPLICATE KEY UPDATE `password` = 'Admin015452#', `role` = 'SUPER_ADMIN';

-- --------------------------------------------------------

--
-- Table structure for table `products`
--

CREATE TABLE IF NOT EXISTS `products` (
  `id` varchar(64) NOT NULL,
  `name_en` varchar(255) NOT NULL,
  `desc_en` text DEFAULT NULL,
  `name_es` varchar(255) DEFAULT '',
  `desc_es` text DEFAULT NULL,
  `name_pt` varchar(255) DEFAULT '',
  `desc_pt` text DEFAULT NULL,
  `price` decimal(10,2) NOT NULL DEFAULT '0.00',
  `category` varchar(50) NOT NULL DEFAULT 'burgers',
  `image` longtext DEFAULT NULL,
  `tags` longtext DEFAULT NULL,
  `is_deal` tinyint(1) NOT NULL DEFAULT '0',
  `deal_badge` varchar(100) DEFAULT NULL,
  `variations` longtext DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

--
-- Dumping data for table `products`
--

INSERT INTO `products` (`id`, `name_en`, `desc_en`, `name_es`, `desc_es`, `name_pt`, `desc_pt`, `price`, `category`, `image`, `tags`, `is_deal`, `deal_badge`) VALUES
('1_1', '1/3lb Cheese Stack 1', '1/3lb beef patty with melted cheese, lettuce, tomato, fries and Pepsi', '1/3lb Cheese Stack 1', 'Carne de res de 1/3 de libra con queso derretido, lechuga, tomate, papas fritas y Pepsi', '1/3lb Cheese Stack 1', 'Hambúrguer de 1/3lb com queijo derretido, alface, tomate, batata frita e Pepsi', 13.00, 'burgers', 'https://i.postimg.cc/02QVd3xr/AQORh-S3a5hxe-O1y-D4rkv-I4s-I-W67MAd-IO9Tuolgs-GXW6k0k6p-YTYvq-Ff7caz-KZEk-TSc-Db-Awn14py-YUdi-KSFIx.jpg', '["popular"]', 0, NULL),
('1_2', 'Hamburger', '1/3lb beef patty with fresh lettuce, tomato, served with fries and Pepsi', 'Hamburguesa', 'Carne de res de 1/3 de libra con lechuga fresca, tomate, servida con papas fritas y Pepsi', 'Hambúrguer', 'Hambúrguer de 1/3lb com alface fresca, tomate, servido com batata frita e Pepsi', 12.00, 'burgers', 'https://i.postimg.cc/Pf9M1pQK/AQPBBVos-B2I3L0xmodke-Ml1z-N9t7tx-DUZj-TWso-JBq-EIq60VFb-E2ZQvp5l-K0ggk-Bsf-Jpm-SJo-RMywsbau-EH3Ofl1.jpg', '[]', 0, NULL),
('1_3', 'Chicken Tenders', 'Crispy golden chicken tenders served with fries and Pepsi', 'Tenders de Pollo', 'Tenders de pollo crujientes y dorados con papas fritas y Pepsi', 'Iscas de Frango (Chicken Tenders)', 'Tiras de frango crocantes e douradas servidas com batata frita e Pepsi', 11.00, 'burgers', 'https://i.postimg.cc/3wv8ynWC/AQPSBJmgc-Cdwyc4l7Smp-V9Vu-NGk-OLw7-1EBarum-H-VCBn-PKm-P-m37c-KSk9cwi-Xvm-LP5Ym4f-Fml-1VOZXa60S3f-H7.jpg', '["popular"]', 0, NULL),
('1_4', 'Chicken Sandwich', 'Crispy chicken tender sandwich served with fries and Pepsi', 'Sándwich de Pollo', 'Sándwich de tenders de pollo crujientes con papas fritas y Pepsi', 'Sanduíche de Frango', 'Sanduíche de frango crocante servido com batata frita e Pepsi', 12.00, 'burgers', 'https://i.postimg.cc/Y98DQCys/AQOh5bgn7Twda-BMZO0r-IXq-ZF6e-EUK63nk-AZO5s-Pjf-P7UHDTy-KGSKO-m-KC22ZBFrr2x-VNRM3LF38Ae3x-C-q-Wn-BKK.jpg', '[]', 0, NULL),
('1_5', 'Wings (5pc)', '5 crispy chicken wings served with fries and Pepsi', 'Alitas (5 pzas)', '5 alitas de pollo crujientes con papas fritas y Pepsi', 'Asas de Frango (5 un)', '5 asas de frango crocantes servidas com batata frita e Pepsi', 12.00, 'burgers', 'https://i.postimg.cc/q70bn77B/AQN74LYA2F3Vdfa-IK3iamy-M3n2a6Fn40f-Ov-RSc-URUhvu-Rx-DYSz-Prc-BJWjc-G9q-Yr-Kv94Aj-m5cjz-Bw-FUl7A668I.jpg', '["popular"]', 0, NULL),
('1_6', 'Hot Dog', 'All-beef hot dog served with fries and Pepsi', 'Hot Dog', 'Hot dog de pura carne de res con papas fritas y Pepsi', 'Cachorro-Quente', 'Cachorro-quente 100% bovino servido com batata frita e Pepsi', 9.00, 'burgers', 'https://i.postimg.cc/RV2bCpYz/AQPYLXaanqp6c-H4c0Wjy7sh-P-x-KZf-Roqp-L6y1p-JCv-B1AOu-Pr0ISGx9H7v-fg-JPK2u4c0joumd-UDux0kf-Zrr7Iyh.jpg', '["bestValue"]', 0, NULL),
('1_7', 'Mini Corn Dogs', 'Mini corn dogs served with fries and Pepsi', 'Mini Corn Dogs', 'Mini corn dogs servidos con papas fritas y Pepsi', 'Mini Corn Dogs', 'Mini corn dogs servidos com batata frita e Pepsi', 10.00, 'burgers', 'https://i.postimg.cc/4NqKypZP/AQOoo-QHh-UYS3m-DAg-OQwd-EJw-Gm-Lk-q-Sn-TBb-BT3LAr-J0ikakl-AEOORo-Pv-ATV-Ja-Kdr-Nar-l9zs7l-X9c0h-Pcz.jpg', '["popular"]', 0, NULL),
('1_8', 'Nuggets', 'Chicken nuggets served with fries and Pepsi', 'Nuggets', 'Nuggets de pollo servidos con papas fritas y Pepsi', 'Nuggets de Frango', 'Nuggets de frango servidos com batata frita e Pepsi', 10.00, 'burgers', 'https://i.postimg.cc/rmHTjCfY/AQNgb-Jslm2Oc-X2S6CCf-Ab-DE7Qr-BYz-Ng-FX3n-Uzpv1zo-Gi-NKs-I7gs-qk-Cveh9l-Ir-Y5Edlpp-OWoukm-Xp-FKksxn.jpg', '["popular"]', 0, NULL),
('2_1', 'Hot Burger Triple Stack', '2 - 1/3 pound all beef cheese burgers with crispy buffalo chicken on a toasted bun, with fries and Pepsi', 'Hot Burger Triple Stack', '2 hamburguesas de carne con queso de 1/3 de libra y pollo búfalo crujiente con papas fritas y Pepsi', 'Hot Burger Triple Stack', '2 hambúrgueres bovinos de 1/3lb com queijo e frango buffalo crocante com batata frita e Pepsi', 18.00, 'burgers', 'https://i.postimg.cc/BbqPcdKL/AQPLad19q-Sm0D1t-RA87Lsdx-G8vb-Yfd-Gq-Jwkwjn-Ehs-Ua2h-UT5w3s-GZ7at-CIn-LAJA5h-Mo-LKnme-XRguz-XZYr-G7.jpg', '["popular"]', 0, NULL),
('2_3', 'Bacon Cheese Stack', '1/3 pound all beef burger with melted cheese covered in bacon on a toasted bun', 'Bacon Cheese Stack', 'Hamburguesa de carne de res de 1/3 de libra con queso derretido y tocino en pan tostado', 'Bacon Cheese Stack', 'Hambúrguer bovino de 1/3lb com queijo derretido e bacon crocante no pão tostado', 14.00, 'burgers', 'https://i.postimg.cc/ZKZWx44H/image.png', '["popular"]', 1, 'HOT DEAL'),
('2_4', 'Rodeo Smoke Stack', '1/3 pound all beef burger topped with onion rings covered in BBQ sauce on a toasted bun', 'Rodeo Smoke Stack', 'Hamburguesa de res de 1/3lb con aros de cebolla y salsa BBQ en pan tostado', 'Rodeo Smoke Stack', 'Hambúrguer bovino de 1/3lb com anéis de cebola e molho BBQ no pão tostado', 14.00, 'burgers', 'https://i.postimg.cc/DyFcJ9N6/image.png', '[]', 0, NULL),
('h_1', 'Hot Burger', 'Single all-beef patty with a spicy kick of buffalo sauce on a toasted bun', 'Hot Burger', 'Hamburguesa de res con un toque picante de salsa búfalo en pan tostado', 'Hot Burger', 'Hambúrguer bovino com molho picante buffalo no pão tostado', 15.00, 'burgers', 'https://i.postimg.cc/L4vYHzLV/image.png', '["popular"]', 0, NULL),
('h_2', 'Double Bacon Cheese Burger', 'Double beef patty with melted cheese and crispy bacon on a toasted bun', 'Hamburguesa Doble Tocino y Queso', 'Doble carne de res con queso derretido y tocino crujiente en pan tostado', 'Hambúrguer Duplo com Bacon e Queijo', 'Hambúrguer duplo de carne com queijo derretido e bacon crocante no pão tostado', 13.00, 'burgers', 'https://i.postimg.cc/Nj0vXbCp/AQPDWpalg-Nc-VQj-RNj8k-RBsb-M3Fjn-Df-Dz-Tgr-OR6rjv-KN39og-VBpa9mr-Sa-Ze-ja4Pz-VSg-Bd-RDq-F-EKds289YY.jpg', '["popular"]', 0, NULL),
('h_3', 'Bacon Cheese Burger', 'Single beef patty with melted cheese and crispy bacon on a toasted bun', 'Hamburguesa de Tocino y Queso', 'Carne de res con queso derretido y tocino crujiente en pan tostado', 'Hambúrguer Bacon Cheese', 'Hambúrguer bovino simples com queijo derretido e bacon crocante no pão tostado', 11.00, 'burgers', 'https://i.postimg.cc/fT280Snj/image.png', '[]', 0, NULL),
('h_4', 'Rodeo Burger', 'Single beef patty topped with crispy onion rings and BBQ sauce on a toasted bun', 'Hamburguesa Rodeo', 'Carne de res con aros de cebolla crujientes y salsa BBQ en pan tostado', 'Hambúrguer Rodeo', 'Hambúrguer bovino simples com anéis de cebola crocantes e molho BBQ no pão tostado', 11.00, 'burgers', 'https://i.postimg.cc/59SxCLVZ/AQOU34B529VWNn5s-Ku-Iu1Zccm-YQs-O8Uvwn-Jd-CDc-JJSd1fja-T76KJYf-Ci7DPf-B2NXiq-Hoy-I3Nh4p0g25DFh-Kw-AW.jpg', '[]', 0, NULL),
('3_1', 'Pizza & Pitcher', 'XL Cheese Pizza with a full Pitcher of Pepsi — perfect for sharing', 'Pizza y Jarra', 'Pizza XL de queso con una jarra llena de Pepsi — perfecta para compartir', 'Pizza e Jarra', 'Pizza de Queijo XL com uma jarra cheia de Pepsi — perfeita para compartilhar', 19.00, 'pizza', 'https://i.postimg.cc/ryWjZQTT/AQMru-DA19w-IRt-Vc-Uguyyp-Zl-MM2jowi59M8g-BId-Ak8f5KRka-X7AH72o0d2or-F-t0v47jo-XX41UCi9m-F0Llg-FRHa.jpg', '["popular","bestValue"]', 1, 'BEST VALUE'),
('3_2', 'Pizza Wings Pepsi', 'XL Cheese Pizza with 10 Wings and a Pitcher of Pepsi', 'Pizza Alitas y Pepsi', 'Pizza XL de queso con 10 alitas y una jarra de Pepsi', 'Combo Pizza, Asas e Pepsi', 'Pizza XL de Queijo com 10 Asas de Frango e uma Jarra de Pepsi', 32.00, 'pizza', 'https://i.postimg.cc/13BYB7qs/image.png', '["popular"]', 1, 'FAMILY DEAL'),
('4_1', 'Fries', 'Small $4 — Large/Cheese/Loaded options available', 'Papas Fritas', 'Pequeña $4 — Opciones grande, con queso y cargadas disponibles', 'Batatas Fritas', 'Pequena $4 — Opções grande, com queijo e especiais disponíveis', 4.00, 'snacks', 'https://i.postimg.cc/mrgdmxz6/AQNRMg-L3-88JPRL-Vxne-Wyj3Kmldm-VI6nu-UEXv5c-Q9Ds8y-P-Ag6yx-Swa-CBci-w-M3zns6op-Rh-Qr2WGm-L4H8c79Xv.jpg', '["bestValue"]', 0, NULL),
('4_2', 'Pretzel', 'Available in Salt, Nacho Cheese or Cinnamon Sugar', 'Pretzel', 'Disponible con sal, queso nacho o azúcar y canela', 'Pretzel', 'Disponível com sal, queijo nacho ou açúcar e canela', 3.50, 'snacks', 'https://i.postimg.cc/ZqXrpXrW/AQN-dm-Rh3Vm-XPKk-Dr-Pid-Y6jukee-Z7-a-WMAFLya-NUZi-DHAGz-R3AWd1Vn-36FGTdp-M7ZOp-V9t7d3-Z2Jzqwhm5b-HY.jpg', '["bestValue"]', 0, NULL),
('4_3', 'Nachos', 'Tortilla chips with nacho cheese. Add Jalapeños, Bacon & Sour Cream', 'Nachos', 'Totopos con queso nacho. Agrega jalapeños, tocino y crema agria', 'Nachos', 'Tortilhas crocantes com queijo nacho. Adicione jalapeños, bacon e creme azedo', 3.50, 'snacks', 'https://i.postimg.cc/tTy4K5yy/AQMfz-Mo1L309U1uzwrs-Apggd2j-i-Nx-PBwoha-FSJFKC6TUf-BCQBUr-Oc366i-AMAm-Ro-Fm-A-YU4UIPb9e-ELf-Ww9Hk-O.jpg', '["popular"]', 0, NULL),
('4_4', 'Cheese Sticks', 'Golden fried mozzarella cheese sticks', 'Dedos de Queso', 'Palitos de queso mozzarella fritos y dorados', 'Palitos de Queijo (Mozzarella Sticks)', 'Palitos de queijo muçarela empanados e fritos', 4.00, 'snacks', 'https://i.postimg.cc/ZKyzLNtS/AQOQf-WUIt-S1m8h-XQPKCb-Br-G5yv-HLQk-RLz-QWu-Mwhx-S8mf-SSC9HIms-W5MTKVzv-HP3vw41L5c3XHzn-vkim-XVi-R0.jpg', '[]', 0, NULL),
('4_5', 'Garlic Poppers', 'Fried garlic parmesan poppers', 'Bocaditos de Ajo y Parmesano', 'Bocaditos crujientes de ajo y queso parmesano', 'Garlic Poppers', 'Petiscos crocantes fritos de alho com parmesão', 5.00, 'snacks', 'https://i.postimg.cc/4N3QCvNZ/AQOvzwb-Pvw-RUZ5i-WXOc2QGufo-Wt-X93ekw-OJTJJRj74j7pdv-Of-Px-LEQ7Dn-UW1z-ski6UHK4WAE96Do-LQx-Har-Vy-O.jpg', '[]', 0, NULL),
('4_6', 'Cinnamon Churritos', 'Cinnamon sugar fried dough — a sweet park favorite', 'Churritos de Canela', 'Masa frita con azúcar y canela — el dulce favorito del parque', 'Churritos de Canela', 'Mini churros crocantes polvilhados com açúcar e canela', 5.00, 'snacks', 'https://i.postimg.cc/Xq58h4k2/AQMy0n-LLrq-ETl-MFD08oy-Zpkw-P2EEr-SFM7Jmra-Jk-HZu-BQmelo8g-Xq2B3g5-n-V4Bkbxi-UFHOXTq2n-Kb-Puvcjs-SK.jpg', '["popular"]', 0, NULL),
('5_1', 'Tots for 2', 'A generous basket of crispy tater tots — great for sharing', 'Papas Croquetitas para 2', 'Una canasta generosa de tater tots crujientes — ideal para compartir', 'Batatas Tots para 2', 'Uma cesta generosa de tater tots crocantes — ótima para compartilhar', 10.00, 'share', 'https://i.postimg.cc/vZbJWNQZ/AQPc-Vr2ECNFg45Hk-S8ANn-ARb-D-DSzu-JOUr-Tt-Mrldm25K3g3Rm-F-t-Xiw-YD-RTQRJgayxbdu-A33n-K77y-PAXol-f-B.jpg', '["popular"]', 0, NULL),
('5_2', 'Fries for 2', 'A large basket of golden fries to share with your crew', 'Papas Fritas para 2', 'Una canasta grande de papas fritas doradas para compartir', 'Batatas Fritas para 2', 'Uma cesta grande de batatas fritas crocantes para compartilhar', 10.00, 'share', 'https://i.postimg.cc/sX7mH3mr/AQOT9pwh-C52hibm9R20UM94Mqwy0ABhxq9t-RLo3STM-d6EZ93sh-Ad9oh5j-E67HFj-VVWU5Mu-Db-WQ9Hi7Ks-QS-i-LJy6ky.jpg', '["bestValue"]', 0, NULL),
('5_3', 'Loaded Tots', 'Crispy tots loaded with cheese, sour cream & bacon. Jalapeños by request.', 'Papas Croquetitas Cargadas', 'Tater tots crujientes con queso, crema agria y tocino. Jalapeños a petición.', 'Batatas Tots Especiais', 'Batatas tots crocantes cobertas com queijo, creme azedo e bacon. Jalapeños a pedido.', 13.00, 'share', 'https://i.postimg.cc/pTsbTYNr/AQNW6U1Op-Y2xad65ec-DVvf-Q2nt-Lz-UE0Lbi-CG9d-Gl-Ii-DYg-JOPDXn-KIEk-VCITIq-CTHFal1Lc7Jcple-Je-WMiz-ZS.jpg', '["popular"]', 0, NULL),
('5_4', 'Loaded Fries', 'Golden fries loaded with cheese, sour cream & bacon. Jalapeños by request.', 'Papas Fritas Cargadas', 'Papas fritas doradas con queso, crema agria y tocino. Jalapeños a petición.', 'Batatas Fritas Especiais', 'Batatas fritas cobertas com queijo derretido, creme azedo e bacon. Jalapeños a pedido.', 13.00, 'share', 'https://i.postimg.cc/fRnFMg30/AQNkp7S9dwc-BBk0Rk-W7L7g2Id-Ulq94PZNe-Hplmkqlzlpm1G9j-YSCcf-Pczfsy8y0RUy-Gfqc4Fs-B0ICTKjyx-Cqf4B.jpg', '["popular"]', 0, NULL),
('6_1', 'Mini Corn Dogs', 'Mini corn dogs with fries and Capri Sun — kids love it!', 'Mini Corn Dogs Infantil', 'Mini corn dogs con papas fritas y Capri Sun — ¡a los niños les encanta!', 'Mini Corn Dogs Infantil', 'Mini corn dogs com batata frita e Capri Sun — as crianças adoram!', 6.00, 'kids', 'https://i.postimg.cc/4NqKypZP/AQOoo-QHh-UYS3m-DAg-OQwd-EJw-Gm-Lk-q-Sn-TBb-BT3LAr-J0ikakl-AEOORo-Pv-ATV-Ja-Kdr-Nar-l9zs7l-X9c0h-Pcz.jpg', '["popular"]', 0, NULL),
('6_2', 'Nuggets', 'Chicken nuggets with fries and Capri Sun', 'Nuggets Infantil', 'Nuggets de pollo con papas fritas y Capri Sun', 'Nuggets Infantil', 'Nuggets de frango com batata frita e Capri Sun', 6.00, 'kids', 'https://i.postimg.cc/rmHTjCfY/AQNgb-Jslm2Oc-X2S6CCf-Ab-DE7Qr-BYz-Ng-FX3n-Uzpv1zo-Gi-NKs-I7gs-qk-Cveh9l-Ir-Y5Edlpp-OWoukm-Xp-FKksxn.jpg', '["popular"]', 0, NULL),
('6_3', 'Grilled Cheese', 'Classic grilled cheese sandwich with chips and Capri Sun', 'Sándwich de Queso Aritado', 'Sándwich clásico de queso tostado con papitas y Capri Sun', 'Misto Quente / Queijo Quente', 'Sanduíche clássico de queijo quente com batatas e Capri Sun', 6.00, 'kids', 'https://i.postimg.cc/GmMb9Cvf/AQP-9y-Qjy2-Db1YKN58N2ex78PRHD2Fo-IJGmyt00IPJn-Kf1-Yg-Zbkt-LIBX0Wl0jo-OKf-VK6Cmpso-Kiu1FH5j-QUh-WQ.jpg', '[]', 0, NULL),
('6_4', 'PB&J', 'Peanut butter and jelly sandwich with chips and Capri Sun', 'Sándwich PB&J', 'Sándwich de crema de maní y jalea con papitas y Capri Sun', 'Sanduíche PB&J', 'Sanduíche de manteiga de amendoim e geléia com batatas e Capri Sun', 6.00, 'kids', 'https://i.postimg.cc/kXpj5YBk/AQNFe-MB57bmxe-XFf-Na-AGvblv-EArp-Xkom-UM7UREvqjnb-Gh-ZEkf2o-TMDmiud-R02jo-z-N-6yrf-DZht-TOox1-b-Q3F.jpg', '[]', 0, NULL),
('drink_1', 'Fountain Drink', 'Small $3 / Large $4', 'Refresco de Máquina', 'Pequeño $3 / Grande $4', 'Refrigerante de Máquina', 'Pequeno $3 / Grande $4', 3.00, 'drinks', '', '[]', 0, NULL),
('drink_2', 'Can Soda', 'Lata', 'Refresco en Lata', 'Lata', 'Refrigerante em Lata', 'Lata', 2.00, 'drinks', '', '[]', 0, NULL),
('drink_3', 'ICEE', 'Frozen slushie', 'ICEE', 'Granizado helado', 'ICEE', 'Raspadinha congelada', 3.50, 'drinks', '', '[]', 0, NULL),
('drink_4', 'Bottled Water', 'Águas', 'Agua Embotellada', 'Aguas', 'Água Mineral', 'Águas', 1.50, 'drinks', '', '[]', 0, NULL),
('drink_5', 'Energy Drinks', 'Celsius e Red Bull', 'Bebidas Energéticas', 'Celsius y Red Bull', 'Energéticos', 'Celsius e Red Bull', 3.50, 'drinks', '', '["popular"]', 0, NULL),
('drink_6', 'Gatorade', 'Sports Drink', 'Gatorade', 'Bebida Deportiva', 'Gatorade', 'Bebida Isotônica', 3.00, 'drinks', '', '[]', 0, NULL),
('drink_7', 'Capri Sun', 'Kids Juice', 'Capri Sun', 'Jugo Infantil', 'Capri Sun', 'Suco Infantil', 1.00, 'drinks', '', '[]', 0, NULL),
('drink_8', 'Coffee', 'Coffee & Frappuccino', 'Café', 'Café y Frappuccino', 'Café', 'Café e Frappuccino', 2.00, 'drinks', '', '[]', 0, NULL),
('drink_9', 'Chips & Candy', 'Assorted Snacks', 'Papas y Dulces', 'Botanas variadas', 'Salgadinhos e Doces', 'Snacks e doces variados', 2.00, 'drinks', '', '[]', 0, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `orders`
--

CREATE TABLE IF NOT EXISTS `orders` (
  `id` varchar(64) NOT NULL,
  `ticket_code` varchar(64) NOT NULL,
  `customer_name` varchar(255) NOT NULL DEFAULT 'Guest',
  `customer_email` varchar(255) DEFAULT '',
  `customer_phone` varchar(64) DEFAULT '',
  `items` text NOT NULL,
  `subtotal` decimal(10,2) NOT NULL DEFAULT '0.00',
  `tax` decimal(10,2) NOT NULL DEFAULT '0.00',
  `total_price` decimal(10,2) NOT NULL,
  `status` varchar(32) NOT NULL DEFAULT 'PAID',
  `payment_method` varchar(32) NOT NULL DEFAULT 'stripe',
  `stripe_session_id` varchar(255) DEFAULT NULL,
  `pickup_time` varchar(64) DEFAULT '15 mins',
  `visit_date` varchar(64) DEFAULT NULL,
  `time_slot` varchar(64) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ticket_code` (`ticket_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

--
-- Dumping data for table `orders`
--

INSERT INTO `orders` (`id`, `ticket_code`, `customer_name`, `customer_email`, `customer_phone`, `items`, `subtotal`, `tax`, `total_price`, `status`, `payment_method`, `pickup_time`, `visit_date`, `time_slot`) VALUES
('ORD-892341', 'FT-892341', 'Carlos Silva', 'info@familyfuntown.com', '(386) 775-7007', '[{"name":"Explorer Pass","quantity":1,"unitPrice":39.99,"totalPrice":39.99}]', 39.99, 2.60, 42.59, 'PAID', 'stripe', '15 mins', '2026-07-27', '10:00 AM - 12:00 PM')
ON DUPLICATE KEY UPDATE `status` = 'PAID';

-- --------------------------------------------------------

--
-- Table structure for table `tickets`
--

CREATE TABLE IF NOT EXISTS `tickets` (
  `id` varchar(64) NOT NULL,
  `order_id` varchar(64) DEFAULT NULL,
  `ticket_code` varchar(64) NOT NULL,
  `guest_name` varchar(255) NOT NULL DEFAULT 'Guest',
  `guest_email` varchar(255) DEFAULT '',
  `guest_phone` varchar(64) DEFAULT '',
  `package_name` varchar(255) NOT NULL,
  `quantity` int(11) NOT NULL DEFAULT '1',
  `total_amount` decimal(10,2) NOT NULL,
  `status` varchar(32) NOT NULL DEFAULT 'VALID',
  `qr_code_data` text,
  `valid_date` varchar(64) NOT NULL,
  `time_slot` varchar(64) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ticket_code` (`ticket_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

--
-- Dumping data for table `tickets`
--

INSERT INTO `tickets` (`id`, `order_id`, `ticket_code`, `guest_name`, `guest_email`, `guest_phone`, `package_name`, `quantity`, `total_amount`, `status`, `qr_code_data`, `valid_date`, `time_slot`) VALUES
('TCK-892341', 'ORD-892341', 'FT-892341', 'Carlos Silva', 'info@familyfuntown.com', '(386) 775-7007', 'Explorer Pass', 1, 42.59, 'VALID', 'https://familyfuntown.com/ticket/FT-892341', '2026-07-27', '10:00 AM - 12:00 PM')
ON DUPLICATE KEY UPDATE `status` = 'VALID';

-- --------------------------------------------------------

--
-- Table structure for table `party_bookings`
--

CREATE TABLE IF NOT EXISTS `party_bookings` (
  `id` varchar(64) NOT NULL,
  `order_id` varchar(64) DEFAULT NULL,
  `contact_name` varchar(255) NOT NULL,
  `contact_email` varchar(255) NOT NULL,
  `contact_phone` varchar(64) NOT NULL,
  `package_name` varchar(255) NOT NULL,
  `booking_date` date NOT NULL,
  `time_slot` varchar(64) NOT NULL,
  `guest_count` int(11) NOT NULL DEFAULT '10',
  `celebrant_name` varchar(255) DEFAULT '',
  `celebrant_age` varchar(64) DEFAULT '',
  `total_cost` decimal(10,2) NOT NULL DEFAULT '0.00',
  `deposit_paid` decimal(10,2) NOT NULL DEFAULT '0.00',
  `balance_due` decimal(10,2) NOT NULL DEFAULT '0.00',
  `status` varchar(32) NOT NULL DEFAULT 'CONFIRMED',
  `special_requests` text,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

COMMIT;
