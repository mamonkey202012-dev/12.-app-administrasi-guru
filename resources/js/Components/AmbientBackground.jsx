import React, { useEffect, useRef } from 'react';

export default function AmbientBackground() {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        let animationFrameId;

        // Resize handler
        const handleResize = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        };
        
        window.addEventListener('resize', handleResize);
        handleResize();

        // Particles
        const particles = [];
        const particleCount = 60;
        
        for (let i = 0; i < particleCount; i++) {
            particles.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                radius: Math.random() * 2 + 1,
                vx: Math.random() * 0.5 - 0.25,
                vy: Math.random() * 0.5 - 0.25,
                alpha: Math.random() * 0.5 + 0.2
            });
        }

        // Animation loop
        const animate = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            
            // Draw connection lines
            ctx.strokeStyle = document.body.classList.contains('theme-dark') 
                ? 'rgba(255, 255, 255, 0.05)' 
                : 'rgba(0, 122, 255, 0.05)';
            ctx.lineWidth = 0.5;

            // Update & Draw particles
            particles.forEach((p, idx) => {
                p.x += p.vx;
                p.y += p.vy;

                // Boundaries
                if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
                if (p.y < 0 || p.y > canvas.height) p.vy *= -1;

                ctx.beginPath();
                ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
                ctx.fillStyle = document.body.classList.contains('theme-dark')
                    ? `rgba(255, 255, 255, ${p.alpha})`
                    : `rgba(0, 122, 255, ${p.alpha * 0.8})`;
                ctx.fill();

                // Draw connections
                for (let j = idx + 1; j < particles.length; j++) {
                    const p2 = particles[j];
                    const dist = Math.hypot(p.x - p2.x, p.y - p2.y);
                    if (dist < 100) {
                        ctx.beginPath();
                        ctx.moveTo(p.x, p.y);
                        ctx.lineTo(p2.x, p2.y);
                        ctx.stroke();
                    }
                }
            });

            animationFrameId = requestAnimationFrame(animate);
        };

        animate();

        return () => {
            window.removeEventListener('resize', handleResize);
            cancelAnimationFrame(animationFrameId);
        };
    }, []);

    return (
        <canvas 
            ref={canvasRef} 
            className="dots-bg fixed inset-0 pointer-events-none z-0" 
        />
    );
}
