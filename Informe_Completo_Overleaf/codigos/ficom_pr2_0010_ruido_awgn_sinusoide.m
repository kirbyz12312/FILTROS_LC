% Ejemplo 10: senal sinusoidal de 2 Hz y SNR = 20 dB
t = 0:0.01:10;
g = sin(2*pi*2*t);
g_ruido = awgn(g,20);

figure
subplot(3,1,1)
plot(t,g)
grid on
title('Senal sinusoidal de 2 Hz')
xlabel('Tiempo (s)')
ylabel('Amplitud')

subplot(3,1,2)
plot(t,g_ruido)
grid on
title('Senal con ruido AWGN, SNR = 20 dB')
xlabel('Tiempo (s)')
ylabel('Amplitud')

subplot(3,1,3)
plot(t,g,t,g_ruido)
grid on
title('Comparacion de senal limpia y con ruido')
xlabel('Tiempo (s)')
ylabel('Amplitud')
legend('Senal original','Senal con ruido')

% Representar las densidades espectrales de potencia
Fs = 1/0.01;
[Pxx,F] = periodogram(g,[],[],Fs);
[Pxx_ruido,F_ruido] = periodogram(g_ruido,[],[],Fs);

figure
plot(F,10*log10(Pxx),F_ruido,10*log10(Pxx_ruido))
grid on
title('Densidad espectral de potencia: senal y senal con ruido')
xlabel('Frecuencia (Hz)')
ylabel('PSD (dB/Hz)')
legend('Senal original','Senal con ruido')
