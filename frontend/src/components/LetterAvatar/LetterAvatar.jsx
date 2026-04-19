import { getAvatarColors } from '../../utils/colorGenerator';
import './LetterAvatar.css';

const LetterAvatar = ({ name, identifier, size = 'medium' }) => {
  const letter = name ? name.charAt(0).toUpperCase() : '?';
  const colorInput = identifier || name || '';
  const { backgroundColor, textColor } = getAvatarColors(colorInput);

  return (
    <div className={`letter-avatar letter-avatar-${size}`} style={{ backgroundColor, color: textColor }} title={name}>
      {letter}
    </div>
  );
};

export default LetterAvatar;
