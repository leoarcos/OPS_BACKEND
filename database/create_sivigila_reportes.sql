CREATE TABLE IF NOT EXISTS `sivigila_reportes` (
  `id`              INT          NOT NULL AUTO_INCREMENT,
  `id_cooperante`   INT          DEFAULT NULL,
  `evento`          VARCHAR(255) NOT NULL,
  `semana_inicial`  TINYINT      NOT NULL,
  `semana_final`    TINYINT      NOT NULL,
  `anio`            SMALLINT     NOT NULL,
  `filename`        VARCHAR(500) DEFAULT NULL,
  `id_usuario`      INT          DEFAULT NULL,
  `nombre_usuario`  VARCHAR(255) DEFAULT NULL,
  `fecha_registro`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_sivigila_cooperante` (`id_cooperante`),
  CONSTRAINT `fk_sivigila_cooperante`
    FOREIGN KEY (`id_cooperante`) REFERENCES `cooperantes` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
