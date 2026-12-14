% Ejemplo 2: filtro paso de baja ideal mediante calculo simbolico
syms t w

% Dos senales sinusoidales de entrada
w1 = 1000;
x1 = cos(2*pi*w1*t);
w2 = 1100;
x2 = cos(2*pi*w2*t);

% Funcion de transferencia del filtro
w_corte = 1001*2*pi;
H_pb = heaviside(w+w_corte)-heaviside(w-w_corte);

% Calcular las salidas en frecuencia
X1 = fourier(x1,t,w);
X2 = fourier(x2,t,w);
Y1 = X1*H_pb;
Y2 = X2*H_pb;

% Calcular las salidas en el dominio del tiempo
y1 = simplify(ifourier(Y1,w,t));
y2 = simplify(ifourier(Y2,w,t));

% Representacion de las salidas
figure
subplot(2,1,1)
fplot(y1,[0 0.01])
grid on
title('Salida para la senal de 1000 Hz (dentro de banda)')
xlabel('Tiempo (s)')
ylabel('Amplitud')

subplot(2,1,2)
fplot(y2,[0 0.01])
grid on
title('Salida para la senal de 1100 Hz (fuera de banda)')
xlabel('Tiempo (s)')
ylabel('Amplitud')
