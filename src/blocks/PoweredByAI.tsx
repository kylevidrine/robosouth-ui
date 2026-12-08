// "Powered by AI Automation" box: a thin white rounded outline, centered 16px white text with gold underlined links.
// Starts empty; every word and both links are filled in on the page.
import type { ComponentConfig } from '@puckeditor/core';
import { NotConnected } from './NotConnected';

export interface PoweredByAIProps {
  emoji: string;
  boldText: string;
  text: string;
  link1Label: string;
  link1Url: string;
  question: string;
  link2Label: string;
  link2Url: string;
}

export const poweredByAIBlock: ComponentConfig<PoweredByAIProps> = {
  label: 'Powered by AI Automation V1',
  fields: {
    emoji: { type: 'text', label: 'Icon (a single emoji)' },
    boldText: { type: 'text', label: 'Bold words' },
    text: { type: 'text', label: 'Text before the first link' },
    link1Label: { type: 'text', label: 'First link text' },
    link1Url: { type: 'text', label: 'First link web address' },
    question: { type: 'text', label: 'Text before the second link' },
    link2Label: { type: 'text', label: 'Second link text' },
    link2Url: { type: 'text', label: 'Second link web address' },
  },
  defaultProps: { emoji: '', boldText: '', text: '', link1Label: '', link1Url: '', question: '', link2Label: '', link2Url: '' },
  render: ({ emoji, boldText, text, link1Label, link1Url, question, link2Label, link2Url, puck }) => {
    if (![emoji, boldText, text, link1Label, question, link2Label].some(Boolean)) {
      return <NotConnected editing={puck.isEditing} text="Powered by AI Automation V1: fill in the words on the right." />;
    }
    const link = 'underline text-[#ffd700]';
    return (
      <div className="px-4">
        <div className="rounded-lg border-2 border-solid border-white p-4 text-center text-base text-white">
          {emoji} <strong>{boldText}</strong> {text}{' '}
          {link1Label && link1Url && <a className={link} href={link1Url} target="_blank" rel="noreferrer noopener">{link1Label}</a>}
          {question}{' '}
          {link2Label && link2Url && <a className={link} href={link2Url} target="_blank" rel="noreferrer noopener">{link2Label}</a>}
        </div>
      </div>
    );
  },
};
