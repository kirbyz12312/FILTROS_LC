
clc;
clear;
close all;

figure(1);

% Frequency limits (kHz)
f1 = 4;
f2 = 8.5;
f3 = 9.5;
f4 = 12;

% Specification boundaries
semilogx([0.1 f1], [3 3], 'b', 'LineWidth', 2);
hold on;
semilogx([f2 f3], [45 45], 'r', 'LineWidth', 2);
semilogx([f4 30], [1 1], 'b', 'LineWidth', 2);

% Vertical boundaries
xline(f1, '--k');
xline(f2, '--k');
xline(f3, '--k');
xline(f4, '--k');

% Labels
text(0.2, 5, 'Passband: A < 3 dB');
text(8.6, 48, 'Stopband: A > 45 dB');
text(13, 3, 'Passband: A < 1 dB');

grid on;
xlabel('Frequency (kHz)');
ylabel('Attenuation (dB)');
title('Band-Stop Filter Specifications');

xlim([0.1 30]);
ylim([0 55]);
