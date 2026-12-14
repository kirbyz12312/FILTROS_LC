% Ejemplo 6: anadir ruido a una sinusoide mediante randn
rng(0,'twister');
t = 0:0.001:2*pi;
g = sin(2*pi*2*t);
g_ruido = g + 0.25*randn(size(t));

figure
subplot(2,1,1)
plot(t,g)
grid on
title('Senal original')
xlabel('Tiempo (s)')
ylabel('Amplitud')

subplot(2,1,2)
plot(t,g_ruido)
grid on
title('Senal con ruido gaussiano')
xlabel('Tiempo (s)')
ylabel('Amplitud')
