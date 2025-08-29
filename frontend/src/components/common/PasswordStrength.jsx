import React from 'react';
import { Check, X } from 'lucide-react';

const PasswordStrength = ({ password, showRequirements = true }) => {
  const requirements = [
    {
      label: 'At least 6 characters',
      test: (pwd) => pwd.length >= 6,
      weight: 25
    },
    {
      label: 'Contains uppercase letter',
      test: (pwd) => /[A-Z]/.test(pwd),
      weight: 25
    },
    {
      label: 'Contains lowercase letter', 
      test: (pwd) => /[a-z]/.test(pwd),
      weight: 25
    },
    {
      label: 'Contains number',
      test: (pwd) => /\d/.test(pwd),
      weight: 25
    }
  ];

  const passedRequirements = requirements.filter(req => req.test(password));
  const strengthScore = passedRequirements.reduce((score, req) => score + req.weight, 0);

  const getStrengthLevel = (score) => {
    if (score === 0) return { level: 'none', color: 'gray', text: '' };
    if (score <= 25) return { level: 'weak', color: 'red', text: 'Weak' };
    if (score <= 50) return { level: 'fair', color: 'yellow', text: 'Fair' };
    if (score <= 75) return { level: 'good', color: 'blue', text: 'Good' };
    return { level: 'strong', color: 'green', text: 'Strong' };
  };

  const strength = getStrengthLevel(strengthScore);

  const getProgressBarColor = (color) => {
    const colors = {
      gray: 'bg-gray-300',
      red: 'bg-red-500',
      yellow: 'bg-yellow-500',
      blue: 'bg-blue-500',
      green: 'bg-green-500'
    };
    return colors[color] || colors.gray;
  };

  const getTextColor = (color) => {
    const colors = {
      gray: 'text-gray-500',
      red: 'text-red-600',
      yellow: 'text-yellow-600',
      blue: 'text-blue-600',
      green: 'text-green-600'
    };
    return colors[color] || colors.gray;
  };

  if (!password) return null;

  return (
    <div className="space-y-2">
      {/* Strength Bar */}
      <div className="space-y-1">
        <div className="flex justify-between items-center">
          <span className="text-xs text-gray-600">Password strength</span>
          {strength.text && (
            <span className={`text-xs font-medium ${getTextColor(strength.color)}`}>
              {strength.text}
            </span>
          )}
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className={`h-2 rounded-full transition-all duration-300 ${getProgressBarColor(strength.color)}`}
            style={{ width: `${strengthScore}%` }}
          />
        </div>
      </div>

      {/* Requirements List */}
      {showRequirements && (
        <div className="space-y-1">
          {requirements.map((req, index) => {
            const isPassed = req.test(password);
            return (
              <div key={index} className="flex items-center text-xs">
                <div className={`mr-2 ${isPassed ? 'text-green-500' : 'text-gray-400'}`}>
                  {isPassed ? (
                    <Check className="w-3 h-3" />
                  ) : (
                    <X className="w-3 h-3" />
                  )}
                </div>
                <span className={isPassed ? 'text-green-700' : 'text-gray-500'}>
                  {req.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default PasswordStrength;