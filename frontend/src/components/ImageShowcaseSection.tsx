
import React from "react";
import heroImage from "@/assets/eduable-hero.jpg";

const ImageShowcaseSection = () => {
  return (
    <section className="w-full pt-0 pb-8 sm:pb-12 bg-white" id="showcase">
      <div className="container px-4 sm:px-6 lg:px-8 mx-auto">
        <div className="max-w-3xl mx-auto text-center mb-8 sm:mb-12 animate-on-scroll">
          <h2 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-gray-900 mb-3 sm:mb-4">
            Empowering Every Student
          </h2>
          <p className="text-base sm:text-lg text-gray-600">
            Our Accessibility Learning Assistant creates personalized, inclusive learning experiences 
            that adapt to each student's unique needs and abilities.
          </p>
        </div>
        
        <div className="rounded-2xl sm:rounded-3xl overflow-hidden shadow-elegant mx-auto max-w-4xl animate-on-scroll">
          <div className="w-full">
            <img 
              src={heroImage} 
              alt="Diverse group of students using accessible educational technology in inclusive classroom environment" 
              className="w-full h-auto object-cover"
            />
          </div>
          <div className="bg-white p-4 sm:p-8">
            <h3 className="text-xl sm:text-2xl font-display font-semibold mb-3 sm:mb-4">Breaking Down Educational Barriers</h3>
            <p className="text-gray-700 text-sm sm:text-base">
              Designed with universal accessibility principles, our platform ensures that students with 
              visual impairments, hearing difficulties, learning disabilities, and motor challenges can 
              all participate fully in their educational journey.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ImageShowcaseSection;
