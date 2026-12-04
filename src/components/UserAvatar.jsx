import { useEffect, useState } from 'react';

export default function UserAvatar({
  name = '',
  imageUrl = '',
  className = 'w-10 h-10 text-[15px]',
}) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [imageUrl]);

  const initial = (name || 'U').trim().charAt(0).toUpperCase() || 'U';
  const showImage = Boolean(imageUrl) && !imgError;

  if (showImage) {
    return (
      <img
        src={imageUrl}
        alt={name ? `${name} profile picture` : 'Profile picture'}
        onError={() => setImgError(true)}
        className={`rounded-full object-cover bg-[#16181C] shrink-0 select-none ${className}`}
      />
    );
  }

  return (
    <div
      className={`rounded-full bg-[#1D9BF0] text-white flex items-center justify-center font-bold uppercase shrink-0 select-none ${className}`}
    >
      {initial}
    </div>
  );
}
