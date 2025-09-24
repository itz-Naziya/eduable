import React, { useState, useEffect } from "react";
import { User } from "lucide-react";

interface UserAvatarProps {
  src?: string | null;
  alt?: string;
  fallbackName?: string;
  className?: string;
  size?: "sm" | "md" | "lg";
}

const UserAvatar: React.FC<UserAvatarProps> = ({
  src,
  alt = "User",
  fallbackName = "User",
  className = "",
  size = "md"
}) => {
  const [imageError, setImageError] = useState(false);
  const [imageSrc, setImageSrc] = useState<string | null>(null);

  const sizeClasses = {
    sm: "h-8 w-8",
    md: "h-10 w-10",
    lg: "h-12 w-12"
  };

  const iconSizes = {
    sm: "h-4 w-4",
    md: "h-5 w-5",
    lg: "h-6 w-6"
  };

  useEffect(() => {
    if (src) {
      // Check if image is cached in localStorage
      const cacheKey = `avatar_${src}`;
      const cachedData = localStorage.getItem(cacheKey);

      if (cachedData) {
        try {
          const { dataUrl, timestamp } = JSON.parse(cachedData);
          // Cache for 24 hours
          if (Date.now() - timestamp < 24 * 60 * 60 * 1000) {
            setImageSrc(dataUrl);
            return;
          }
        } catch (e) {
          localStorage.removeItem(cacheKey);
        }
      }

      // Load image and cache it
      const img = new Image();
      img.crossOrigin = "anonymous";

      img.onload = () => {
        // Convert to data URL for caching
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.8);

          // Cache the image
          localStorage.setItem(cacheKey, JSON.stringify({
            dataUrl,
            timestamp: Date.now()
          }));

          setImageSrc(dataUrl);
        } catch (e) {
          // Fallback to direct URL if canvas fails
          setImageSrc(src);
        }
      };

      img.onerror = () => {
        setImageError(true);
      };

      // Add cache-busting parameter to avoid 429 errors
      const url = new URL(src);
      url.searchParams.set('t', Date.now().toString());
      img.src = url.toString();
    }
  }, [src]);

  // Generate initials from name
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  if (!src || imageError || !imageSrc) {
    const initials = fallbackName ? getInitials(fallbackName) : null;

    return (
      <div
        className={`${sizeClasses[size]} rounded-full bg-eduable-100 dark:bg-eduable-900/20 flex items-center justify-center flex-shrink-0 ${className}`}
      >
        {initials ? (
          <span className="text-eduable-600 dark:text-eduable-400 font-medium text-sm">
            {initials}
          </span>
        ) : (
          <User className={`${iconSizes[size]} text-eduable-600 dark:text-eduable-400`} />
        )}
      </div>
    );
  }

  return (
    <img
      src={imageSrc}
      alt={alt}
      className={`${sizeClasses[size]} rounded-full object-cover flex-shrink-0 ${className}`}
    />
  );
};

export default UserAvatar;