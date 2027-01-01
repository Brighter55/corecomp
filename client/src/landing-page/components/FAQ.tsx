import { useState } from "react";
import { ChevronDown } from "lucide-react";

const faqItems = [
  {
    id: "item-1",
    title: "How many companies can CoreComp research?",
    content:
      "Our financial data are from U.S. Securities and Exchange Commission (SEC) filings, so if the company you are looking for files with the SEC, you are able to search it with CoreComp. This means comprehensive coverage for US-listed companies.",
  },
  {
    id: "item-2",
    title: "Who is CoreComp for?",
    content:
      "CoreComp is built to be beginner-friendly enough so that even people with no background in finance can understand company fundamentals, while still being useful for experienced investors.",
  },
  {
    id: "item-3",
    title: "Help?",
    content: "If you encounter any problems, contact our support at support@corecomp.cc.",
  },
  {
    id: "item-4",
    title: "Will CoreComp have new features?",
    content:
      "CoreComp is always evolving. We continuously explore new analysis tools that can provide more value to investors.",
  },
];

export default function FAQ() {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <div className="faq-list">
      {faqItems.map((item) => {
        const open = openId === item.id;
        const questionId = `faq-q-${item.id}`;
        const answerId = `faq-a-${item.id}`;
        return (
          <div className="faq-item" key={item.id}>
            <h3 className="faq-q">
              <button
                className="faq-toggle"
                type="button"
                id={questionId}
                aria-expanded={open}
                aria-controls={answerId}
                onClick={() => setOpenId(open ? null : item.id)}
              >
                <span className="faq-q-text">{item.title}</span>
                <ChevronDown className="od-icon icon-20 faq-chevron" aria-hidden="true" />
              </button>
            </h3>
            <div
              className="faq-a"
              id={answerId}
              role="region"
              aria-labelledby={questionId}
              hidden={!open}
            >
              <p>{item.content}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
