% Ejemplo 4: filtro Butterworth de orden 3
orden = 3;
w_corte = 1000;
[Y,X] = butter(orden,w_corte,'s');
b = tf(Y,X);

figure
step(b)
grid on
title('Butterworth de orden 3 - respuesta al escalon')
xlabel('Tiempo (s)')
ylabel('Amplitud')

figure
impulse(b)
grid on
title('Butterworth de orden 3 - respuesta impulsiva')
xlabel('Tiempo (s)')
ylabel('Amplitud')

figure
bode(b)
grid on
title('Butterworth de orden 3 - diagrama de Bode')
