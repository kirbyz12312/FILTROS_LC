% Ejemplo 3: filtro RC de primer orden
R = 10e3;
C = 10e-12;
Y = 1;
X = [R*C 1];
filtroRC = tf(Y,X);

figure
step(filtroRC)
grid on
title('Filtro RC de primer orden - respuesta al escalon')
xlabel('Tiempo (s)')
ylabel('Amplitud')

figure
impulse(filtroRC)
grid on
title('Filtro RC de primer orden - respuesta impulsiva')
xlabel('Tiempo (s)')
ylabel('Amplitud')

figure
bode(filtroRC)
grid on
title('Filtro RC de primer orden - diagrama de Bode')
