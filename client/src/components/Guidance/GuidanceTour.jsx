import React, { useState, useEffect } from 'react';
import './GuidanceTour.css';

const GuidanceTour = ({ config, onClose }) => {
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    if (!config.steps[currentStep].autoplay) return;

    const timer = setTimeout(() => {
      if (currentStep < config.steps.length - 1) {
        setCurrentStep(prev => prev + 1);
      } else {
        onClose();
      }
    }, config.steps[currentStep].delay || 3000);

    return () => clearTimeout(timer);
  }, [currentStep, config, onClose]);

  const step = config.steps[currentStep];

  return (
    <div className="guidance-tour-overlay">
      <div className="guidance-tour-card">
        <h3>{step.title}</h3>
        <p>{step.content}</p>
        <button onClick={onClose}>Close</button>
      </div>
    </div>
  );
};

export default GuidanceTour;
