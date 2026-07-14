import React, { useEffect, useRef } from 'react';

interface WaveformProps {
  status: 'idle' | 'listening' | 'processing' | 'speaking';
}

export const Waveform: React.FC<WaveformProps> = ({ status }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas resolution
    const resizeCanvas = () => {
      canvas.width = canvas.parentElement?.clientWidth || 300;
      canvas.height = canvas.parentElement?.clientHeight || 200;
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    let phase = 0;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const width = canvas.width;
      const height = canvas.height;
      const centerY = height / 2;

      phase += 0.05;

      // Draw custom waves based on voice status
      if (status === 'listening') {
        // Show active, multi-layered colorful listening waves (microphone input)
        const waveColors = [
          'rgba(147, 51, 234, 0.4)', // Purple
          'rgba(59, 130, 246, 0.3)', // Blue
          'rgba(168, 85, 247, 0.2)', // Pink
        ];

        waveColors.forEach((color, i) => {
          ctx.beginPath();
          ctx.strokeStyle = color;
          ctx.lineWidth = i === 0 ? 3 : 1.5;

          const amplitude = 30 + i * 10;
          const frequency = 0.015 - i * 0.003;
          const speedMultiplier = 1 + i * 0.2;

          for (let x = 0; x < width; x++) {
            const y = centerY + Math.sin(x * frequency + phase * speedMultiplier) * amplitude * Math.sin((x / width) * Math.PI);
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        });
      } else if (status === 'speaking') {
        // Show glowing orange/indigo waveform (assistant speaking)
        const waveColors = [
          'rgba(168, 85, 247, 0.6)', // Glowing purple
          'rgba(99, 102, 241, 0.4)',  // Indigo
        ];

        waveColors.forEach((color, i) => {
          ctx.beginPath();
          ctx.strokeStyle = color;
          ctx.lineWidth = 4 - i * 2;

          const amplitude = 45 - i * 15;
          const frequency = 0.025;
          const speedMultiplier = 1.5;

          for (let x = 0; x < width; x++) {
            const y = centerY + Math.sin(x * frequency - phase * speedMultiplier) * amplitude * Math.sin((x / width) * Math.PI) * (0.4 + 0.6 * Math.sin(phase + x * 0.005));
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        });
      } else if (status === 'processing') {
        // Slow circular morphing radar wave
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(147, 51, 234, 0.3)';
        ctx.lineWidth = 2;
        const radius = 35 + Math.sin(phase) * 5;
        ctx.arc(width / 2, centerY, radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.beginPath();
        ctx.strokeStyle = 'rgba(59, 130, 246, 0.2)';
        ctx.lineWidth = 1;
        ctx.arc(width / 2, centerY, radius + 15, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // Idle: Single flat horizontal line with gentle breathing animation
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.lineWidth = 2;
        ctx.moveTo(0, centerY);

        for (let x = 0; x < width; x++) {
          const y = centerY + Math.sin(x * 0.005 + phase * 0.2) * 2;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(width, centerY);
        ctx.stroke();
      }

      animationRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [status]);

  return (
    <div className="w-full h-full min-h-[160px] relative">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />
    </div>
  );
};
export default Waveform;
