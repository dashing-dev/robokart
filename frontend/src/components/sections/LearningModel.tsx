import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { learningModel } from "@/content/home";

/** Learn → Build → Test → Innovate → Compete → Lead, as a numbered sequence on navy. */
export function LearningModel() {
  return (
    <section
      aria-labelledby="learning-title"
      className="on-dark bg-navy-900 py-14 text-white lg:py-20"
    >
      <Container>
        <SectionHeading
          index="01"
          label="Learning model"
          title={learningModel.title}
          titleId="learning-title"
          tone="dark"
        >
          <p>{learningModel.lede}</p>
        </SectionHeading>

        <ol className="mt-12 grid grid-cols-2 border-t border-navy-700 sm:grid-cols-3 lg:grid-cols-6">
          {learningModel.steps.map((step, i) => (
            <li
              key={step}
              className="border-b border-navy-700 py-6 pr-4 sm:border-r sm:pl-5 sm:first:pl-0 lg:border-b-0 lg:last:border-r-0"
            >
              <span className="label-mono block text-navy-300">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="mt-6 block font-display text-2xl font-bold text-white sm:text-[1.65rem]">
                {step}
              </span>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
