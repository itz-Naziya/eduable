
import React from "react";

const SpecsSection = () => {
  return (
    <section className="w-full py-6 sm:py-10 bg-white" id="accessibility-impact">
      <div className="container px-4 sm:px-6 lg:px-8 mx-auto">
        {/* Header with badge and line */}
        <div className="flex items-center gap-4 mb-8 sm:mb-16">
          <div className="flex items-center gap-4">
            <div className="eduable-chip">
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-eduable-500 text-white mr-2">3</span>
              <span>Impact</span>
            </div>
          </div>
          <div className="flex-1 h-[1px] bg-gray-300"></div>
        </div>
        
        {/* Main content with text mask image - responsive text sizing */}
        <div className="max-w-5xl pl-4 sm:pl-8">
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-display leading-tight mb-8 sm:mb-12">
            <span className="block bg-clip-text text-transparent bg-[url('/text-mask-image.jpg')] bg-cover bg-center">
              Eduable bridges the accessibility gap in education, ensuring every student can participate fully in learning activities. Our technology transforms barriers into opportunities, creating truly inclusive classroom environments where diversity drives innovation.
            </span>
          </h2>
        </div>
      </div>
    </section>
  );
};

export default SpecsSection;
