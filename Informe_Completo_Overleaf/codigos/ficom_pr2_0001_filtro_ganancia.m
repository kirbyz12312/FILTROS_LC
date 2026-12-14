% Ejemplo 1: LTI ideal de ganancia 1/3
X = 3;
Y = 1;
lti1 = tf(Y,X);

figure
step(lti1)
grid on
title('LTI ideal de ganancia 1/3 - respuesta al escalon')
xlabel('Tiempo (s)')
ylabel('Amplitud')

figure
impulse(lti1)
grid on
title('LTI ideal de ganancia 1/3 - respuesta impulsiva')
xlabel('Tiempo (s)')
ylabel('Amplitud')

H1 = freqresp(lti1,1)

figure
bode(lti1)
grid on
title('LTI ideal de ganancia 1/3 - diagrama de Bode')
