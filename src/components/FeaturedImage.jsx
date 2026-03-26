import React from 'react';

export default function FeaturedImage({ image, className = '' }) {
  if (!image?.url) return null;

  return (
    <figure className={`m-0${className ? ' ' + className : ''}`}>
      <img
        src={image.url}
        alt={image.alt || ''}
        width={image.width}
        height={image.height}
        className="w-full h-auto"
        loading="eager"
        decoding="async"
        fetchpriority="high"
      />
    </figure>
  );
}
