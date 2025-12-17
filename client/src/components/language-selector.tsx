import { motion } from 'framer-motion';
import { useQuizStore } from '@/lib/store';
import { LANGUAGES, type Language } from '@/lib/types';
import { cn } from '@/lib/utils';

export function LanguageSelector() {
  const { selectedLanguage, setSelectedLanguage } = useQuizStore();

  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
      {LANGUAGES.map((language, index) => (
        <LanguageCard
          key={language.id}
          language={language}
          isSelected={selectedLanguage.id === language.id}
          onClick={() => setSelectedLanguage(language)}
          index={index}
        />
      ))}
    </div>
  );
}

interface LanguageCardProps {
  language: Language;
  isSelected: boolean;
  onClick: () => void;
  index: number;
}

function LanguageCard({ language, isSelected, onClick, index }: LanguageCardProps) {
  return (
    <motion.button
      onClick={onClick}
      className={cn(
        'group relative flex flex-col items-center gap-2 rounded-lg border p-3 transition-all duration-200',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        isSelected
          ? 'border-primary bg-primary/10 shadow-md shadow-primary/10'
          : 'border-border/50 bg-card/50 hover-elevate'
      )}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay: index * 0.02 }}
      whileTap={{ scale: 0.95 }}
      data-testid={`button-language-${language.id}`}
      aria-label={`Select ${language.name}`}
      aria-pressed={isSelected}
    >
      <motion.div
        className="relative h-8 w-8"
        animate={isSelected ? { scale: 1.1 } : { scale: 1 }}
        transition={{ duration: 0.15 }}
      >
        <img
          src={language.icon}
          alt={`${language.name} logo`}
          className="h-full w-full object-contain"
          loading="lazy"
        />
      </motion.div>
      <span className={cn(
        'text-xs font-medium transition-colors',
        isSelected ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'
      )}>
        {language.name}
      </span>
      {isSelected && (
        <motion.div
          className="absolute inset-0 rounded-lg border-2 border-primary"
          layoutId="language-selection"
          transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
        />
      )}
    </motion.button>
  );
}
