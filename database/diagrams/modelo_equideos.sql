-- Modelo EER do projeto Equideos

CREATE DATABASE IF NOT EXISTS `modelo_equideos`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;
USE `modelo_equideos`;

CREATE TABLE `pelagem` (
  `id` VARCHAR(36) NOT NULL,
  `nome` VARCHAR(256) NOT NULL,
  `deleted_at` DATETIME NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB;

CREATE TABLE `raca` (
  `id` VARCHAR(36) NOT NULL,
  `nome` VARCHAR(256) NOT NULL,
  `deleted_at` DATETIME NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB;

CREATE TABLE `Equídeo` (
  `pk_id_equideo` VARCHAR(36) NOT NULL,
  `nome` VARCHAR(256) NOT NULL,
  `sexo` VARCHAR(1) NOT NULL,
  `data_nascimento` DATE NOT NULL,
  `raca_id` VARCHAR(36) NULL,
  -- Raça em texto livre, de antes do cadastro de raças; mantida só para a migração
  `raca` VARCHAR(256) NULL,
  `pelagem_id` VARCHAR(36) NOT NULL,
  `pai_id` VARCHAR(36) NULL,
  `mae_id` VARCHAR(36) NULL,
  `nome_pai` VARCHAR(256) NULL,
  `nome_mae` VARCHAR(256) NULL,
  PRIMARY KEY (`pk_id_equideo`),
  INDEX `IDX_equideo_pelagem_id` (`pelagem_id`),
  INDEX `IDX_equideo_raca_id` (`raca_id`),
  INDEX `IDX_equideo_pai_id` (`pai_id`),
  INDEX `IDX_equideo_mae_id` (`mae_id`),
  CONSTRAINT `FK_equideo_pelagem` FOREIGN KEY (`pelagem_id`)
    REFERENCES `pelagem` (`id`),
  CONSTRAINT `FK_equideo_raca` FOREIGN KEY (`raca_id`)
    REFERENCES `raca` (`id`),
  CONSTRAINT `FK_equideo_pai` FOREIGN KEY (`pai_id`)
    REFERENCES `Equídeo` (`pk_id_equideo`) ON DELETE SET NULL,
  CONSTRAINT `FK_equideo_mae` FOREIGN KEY (`mae_id`)
    REFERENCES `Equídeo` (`pk_id_equideo`) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE `foto` (
  `id` VARCHAR(36) NOT NULL,
  `url` VARCHAR(512) NOT NULL,
  `equideo_id` VARCHAR(36) NOT NULL,
  PRIMARY KEY (`id`),
  INDEX `IDX_foto_equideo_id` (`equideo_id`),
  CONSTRAINT `FK_foto_equideo` FOREIGN KEY (`equideo_id`)
    REFERENCES `Equídeo` (`pk_id_equideo`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE `caracteristica` (
  `id` VARCHAR(36) NOT NULL,
  `equideo_id` VARCHAR(36) NOT NULL,
  `nome` VARCHAR(256) NOT NULL,
  `descricao` TEXT NULL,
  `coordenada_x` FLOAT NOT NULL,
  `coordenada_y` FLOAT NOT NULL,
  `imagem` VARCHAR(512) NULL,
  `alt` TEXT NOT NULL,
  PRIMARY KEY (`id`),
  INDEX `IDX_caracteristica_equideo_id` (`equideo_id`),
  CONSTRAINT `FK_caracteristica_equideo` FOREIGN KEY (`equideo_id`)
    REFERENCES `Equídeo` (`pk_id_equideo`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE `ficha_sanitaria` (
  `id` VARCHAR(36) NOT NULL,
  `equideo_id` VARCHAR(36) NOT NULL,
  `observacoes_gerais` TEXT NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `UQ_ficha_sanitaria_equideo_id` (`equideo_id`),
  CONSTRAINT `FK_ficha_sanitaria_equideo` FOREIGN KEY (`equideo_id`)
    REFERENCES `Equídeo` (`pk_id_equideo`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE `atendimento` (
  `id` VARCHAR(36) NOT NULL,
  `ficha_sanitaria_id` VARCHAR(36) NOT NULL,
  `data_atendimento` DATE NOT NULL,
  `veterinario` VARCHAR(256) NOT NULL,
  `motivo` TEXT NOT NULL,
  `diagnostico` TEXT NULL,
  `observacoes` TEXT NULL,
  PRIMARY KEY (`id`),
  INDEX `IDX_atendimento_ficha_sanitaria_id` (`ficha_sanitaria_id`),
  CONSTRAINT `FK_atendimento_ficha_sanitaria` FOREIGN KEY (`ficha_sanitaria_id`)
    REFERENCES `ficha_sanitaria` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE `vacinacao` (
  `id` VARCHAR(36) NOT NULL,
  `ficha_sanitaria_id` VARCHAR(36) NOT NULL,
  `nome_vacina` VARCHAR(256) NOT NULL,
  `data_aplicacao` DATE NOT NULL,
  `dose` VARCHAR(100) NULL,
  `lote` VARCHAR(100) NULL,
  `proxima_dose` DATE NULL,
  PRIMARY KEY (`id`),
  INDEX `IDX_vacinacao_ficha_sanitaria_id` (`ficha_sanitaria_id`),
  CONSTRAINT `FK_vacinacao_ficha_sanitaria` FOREIGN KEY (`ficha_sanitaria_id`)
    REFERENCES `ficha_sanitaria` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE `reproducao` (
  `id` VARCHAR(36) NOT NULL,
  `equideo_id` VARCHAR(36) NOT NULL,
  `reprodutor_id` VARCHAR(36) NULL,
  `nome_reprodutor` VARCHAR(256) NULL,
  `tipo_cobertura` VARCHAR(30) NOT NULL,
  `data_cobertura` DATE NULL,
  `data_confirmacao_prenhez` DATE NULL,
  `data_prevista_parto` DATE NULL,
  `data_parto` DATE NULL,
  `situacao` VARCHAR(20) NOT NULL,
  PRIMARY KEY (`id`),
  INDEX `IDX_reproducao_equideo_id` (`equideo_id`),
  INDEX `IDX_reproducao_reprodutor_id` (`reprodutor_id`),
  CONSTRAINT `FK_reproducao_equideo` FOREIGN KEY (`equideo_id`)
    REFERENCES `Equídeo` (`pk_id_equideo`) ON DELETE CASCADE,
  CONSTRAINT `FK_reproducao_reprodutor` FOREIGN KEY (`reprodutor_id`)
    REFERENCES `Equídeo` (`pk_id_equideo`) ON DELETE SET NULL
) ENGINE=InnoDB;


