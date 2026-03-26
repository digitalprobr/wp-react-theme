import React, { useState, useEffect } from 'react';
import slide1 from '../../assets/images/banner-_0000.jpg';
import slide2 from '../../assets/images/banner-_0001.jpg';

const SLIDESHOW_IMAGES = [slide1, slide2];

export default function Slideshow({ images = SLIDESHOW_IMAGES, interval = 4000 }) {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % images.length);
    }, interval);
    return () => clearInterval(timer);
  }, [images.length, interval]);

  return (
    <div className="relative w-full max-w-4xl mx-auto mt-6 rounded-lg overflow-hidden shadow-lg">
      {images.map((img, idx) => (
        <img
          key={idx}
          src={img}
          alt={`Slide ${idx + 1}`}
          className={`w-full h-64 object-cover transition-opacity duration-700 ${idx === current ? 'opacity-100' : 'opacity-0 absolute top-0 left-0'}`}
          style={{ zIndex: idx === current ? 1 : 0 }}
        />
      ))}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2">
        {images.map((_, idx) => (
          <button
            key={idx}
            className={`w-3 h-3 rounded-full ${idx === current ? 'bg-primary' : 'bg-gray-300'}`}
            onClick={() => setCurrent(idx)}
            aria-label={`Go to slide ${idx + 1}`}
          />
        ))}
      </div>
    </div>
  );
}
