
figure(2);

% Normalized frequency limits
Wp = 1;
Ws = 5.27;

% Specification boundaries
semilogx([0.1 Wp], [1 1], 'b', 'LineWidth', 2);
hold on;
semilogx([Ws 20], [45 45], 'r', 'LineWidth', 2);

% Vertical boundaries
xline(Wp, '--k');
xline(Ws, '--k');

% Labels
text(0.15, 3, 'Passband: Ap = 1 dB');
text(6, 48, 'Stopband: As = 45 dB');

grid on;
xlabel('Normalized Frequency (\Omega)');
ylabel('Attenuation (dB)');
title('Normalized Chebyshev Low-Pass Prototype');

xlim([0.1 20]);
ylim([0 55]);
