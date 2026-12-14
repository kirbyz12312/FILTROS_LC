% Ejemplo 8: ruido de 0.5 W sobre una carga de 100 ohmios
ruido = wgn(1000,1,0.5,100,'linear');

media = mean(ruido)
potencia_media = mean(ruido.^2)/100
