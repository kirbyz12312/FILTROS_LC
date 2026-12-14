% Ejemplo 7: vector de ruido de 1000 elementos y 2 dBm de potencia
ruido = wgn(1000,1,2,'dBm');

media = mean(ruido)
potencia_media = mean(ruido.^2)
