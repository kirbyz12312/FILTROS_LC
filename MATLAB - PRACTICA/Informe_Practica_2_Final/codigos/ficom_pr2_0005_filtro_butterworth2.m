% Ejemplo 5: filtro Butterworth con bandas especificadas
w_paso = 5*pi*1000;
w_rechazo = 25*pi*1000;
aten_paso = 2;
aten_rechazo = 30;

[n,w_corte] = buttord(w_paso,w_rechazo,aten_paso,aten_rechazo,'s');
[Y,X] = butter(n,w_corte,'s');
b = tf(Y,X);

n
w_corte

figure
step(b)
grid on
title('Butterworth con bandas especificadas - respuesta al escalon')
xlabel('Tiempo (s)')
ylabel('Amplitud')

figure
impulse(b)
grid on
title('Butterworth con bandas especificadas - respuesta impulsiva')
xlabel('Tiempo (s)')
ylabel('Amplitud')

figure
bode(b)
grid on
title('Butterworth con bandas especificadas - diagrama de Bode')
