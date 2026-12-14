% Ejemplo 9: anadir ruido AWGN a una senal cuadrada con SNR = 15 dB
t = 0:0.01:10;
g = square(t);
g_ruido = awgn(g,15);

figure
subplot(2,1,1)
plot(t,g)
grid on
title('Senal cuadrada')
xlabel('Tiempo (s)')
ylabel('Amplitud')

subplot(2,1,2)
plot(t,g_ruido)
grid on
title('Senal cuadrada con ruido AWGN, SNR = 15 dB')
xlabel('Tiempo (s)')
ylabel('Amplitud')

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
