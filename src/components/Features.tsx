
import React, { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import textToSpeechImage from "@/assets/text-to-speech-feature.jpg";
import speechToTextImage from "@/assets/speech-to-text-feature.jpg";
import dyslexiaFontsImage from "@/assets/dyslexia-fonts-feature.jpg";
import userInterfaceImage from "@/assets/user-interface-feature.jpg";
import crossDeviceImage from "@/assets/cross-device-feature.jpg";

interface FeatureCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  index: number;
  image: string;
}

const FeatureCard = ({ icon, title, description, index, image }: FeatureCardProps) => {
  const cardRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("animate-fade-in");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    
    if (cardRef.current) {
      observer.observe(cardRef.current);
    }
    
    return () => {
      if (cardRef.current) {
        observer.unobserve(cardRef.current);
      }
    };
  }, []);
  
  return (
    <div 
      ref={cardRef}
      className={cn(
        "feature-card glass-card opacity-0 p-0 overflow-hidden",
        "lg:hover:bg-gradient-to-br lg:hover:from-white lg:hover:to-eduable-50",
        "transition-all duration-300"
      )}
      style={{ animationDelay: `${0.1 * index}s` }}
    >
      <div className="aspect-video overflow-hidden">
        <img 
          src={image} 
          alt={title} 
          className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
        />
      </div>
      <div className="p-4 sm:p-6">
        <div className="rounded-full bg-eduable-50 w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center text-eduable-500 mb-4 sm:mb-5">
          {icon}
        </div>
        <h3 className="text-lg sm:text-xl font-semibold mb-2 sm:mb-3">{title}</h3>
        <p className="text-gray-600 text-sm sm:text-base">{description}</p>
      </div>
    </div>
  );
};

const Features = () => {
  const sectionRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const elements = entry.target.querySelectorAll(".fade-in-element");
            elements.forEach((el, index) => {
              setTimeout(() => {
                el.classList.add("animate-fade-in");
              }, index * 100);
            });
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    
    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }
    
    return () => {
      if (sectionRef.current) {
        observer.unobserve(sectionRef.current);
      }
    };
  }, []);
  
  return (
    <section className="py-12 sm:py-16 md:py-20 pb-0 relative bg-gray-50" id="features" ref={sectionRef}>
      <div className="section-container">
        <div className="text-center mb-10 sm:mb-16">
          <div className="eduable-chip mx-auto mb-3 sm:mb-4 opacity-0 fade-in-element">
            <span>Five Key Features</span>
          </div>
          <h2 className="section-title mb-3 sm:mb-4 opacity-0 fade-in-element">
            Accessibility Learning <br className="hidden sm:block" />Assistant Features
          </h2>
          <p className="section-subtitle mx-auto opacity-0 fade-in-element">
            Comprehensive tools designed to make education accessible and inclusive for students with diverse learning needs.
          </p>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 md:gap-8">
          <FeatureCard
            icon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 sm:w-6 sm:h-6"><path d="m9 12 2 2 4-4"></path><path d="M21 12c.552 0 1-.448 1-1s-.448-1-1-1"></path><path d="M3 12c-.552 0-1-.448-1-1s.448-1 1-1"></path><path d="M12 21c-.552 0-1-.448-1-1s.448-1 1-1"></path><path d="M12 3c.552 0 1 .448 1 1s-.448 1-1 1"></path></svg>}
            title="Text-to-Speech"
            description="Advanced AI-powered text-to-speech technology that converts written content into natural, clear audio for students with visual impairments or reading difficulties."
            index={0}
            image={textToSpeechImage}
          />
          <FeatureCard
            icon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 sm:w-6 sm:h-6"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" x2="12" y1="19" y2="23"></line><line x1="8" x2="16" y1="23" y2="23"></line></svg>}
            title="Speech-to-Text"
            description="Accurate speech recognition that converts spoken words into written text, enabling students with motor difficulties to participate fully in written activities."
            index={1}
            image={speechToTextImage}
          />
          <FeatureCard
            icon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 sm:w-6 sm:h-6"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14,2 14,8 20,8"></polyline><line x1="16" x2="8" y1="13" y2="13"></line><line x1="16" x2="8" y1="17" y2="17"></line><polyline points="10,9 9,9 8,9"></polyline></svg>}
            title="Dyslexia-Friendly Fonts & Overlays"
            description="Specialized fonts and color overlays scientifically designed to reduce reading difficulty for students with dyslexia and other reading challenges."
            index={2}
            image={dyslexiaFontsImage}
          />
          <FeatureCard
            icon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 sm:w-6 sm:h-6"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><path d="m20.4 14.5L16 10 4 20"></path></svg>}
            title="User-Friendly Interface"
            description="Intuitive, customizable interface with large buttons, high contrast options, and simplified navigation designed for students with various accessibility needs."
            index={3}
            image={userInterfaceImage}
          />
          <FeatureCard
            icon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 sm:w-6 sm:h-6"><rect width="20" height="16" x="2" y="3" rx="2"></rect><path d="M8 21h8"></path><path d="M12 17v4"></path><path d="m22 3-5 5-5-5"></path></svg>}
            title="Cross-Device Synchronization"
            description="Seamless synchronization across tablets, computers, and smartphones, allowing students to access their personalized learning environment anywhere."
            index={4}
            image={crossDeviceImage}
          />
        </div>
      </div>
    </section>
  );
};

export default Features;
