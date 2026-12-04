import React from 'react';

/**
 * Official UNIWAY Brand Asset Component
 * Uses the official provided logo image:
 * /assets/aistudio/4b396b47-ab07-4a48-9372-b212aa9e3e5a-removebg-preview__1__8889eb42.png
 * 
 * Affiliation:
 * كلية البنات للآداب والعلوم والتربية – جامعة عين شمس
 */
export default function UniwayLogo({ 
  size = 'md', 
  showSubtitle = true, 
  showFacultyBadge = true,
  className = '',
  orientation = 'horizontal' 
}) {
  const logoSrc = "/assets/aistudio/4b396b47-ab07-4a48-9372-b212aa9e3e5a-removebg-preview__1__8889eb42.png";

  const imageSizes = {
    sm: 'h-8',
    md: 'h-10',
    lg: 'h-14',
    xl: 'h-20'
  };

  return (
    <div className={`flex items-center gap-2.5 ${orientation === 'vertical' ? 'flex-col text-center' : ''} ${className}`}>
      {/* Official Provided UNIWAY Logo Asset */}
      <img
        src={logoSrc}
        alt="UNIWAY - كلية البنات للآداب والعلوم والتربية"
        className={`${imageSizes[size] || imageSizes.md} w-auto object-contain shrink-0 transition-transform active:scale-95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.06)]`}
        loading="eager"
      />

      {/* College Identity Lockup */}
      {(showSubtitle || showFacultyBadge) && (
        <div className={`flex flex-col justify-center leading-tight ${orientation === 'vertical' ? 'text-center' : 'text-right'}`}>
          {showFacultyBadge && (
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-md bg-[#B8D6C3]/25 text-[#244b33] dark:text-[#B8D6C3] border border-[#B8D6C3]/40 leading-none">
                جامعة عين شمس
              </span>
            </div>
          )}

          {showSubtitle && (
            <p className="text-[10.5px] text-[#555870] dark:text-[#B9B5E8] font-bold mt-1 tracking-tight leading-snug">
              كلية البنات للآداب والعلوم والتربية
            </p>
          )}
        </div>
      )}
    </div>
  );
}
