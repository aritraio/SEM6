import type { Root, RootContent } from 'mdast';
import { visit } from 'unist-util-visit';

export type CalloutType = 'formula' | 'exam-tip' | 'warning' | 'definition';

export const CALLOUT_DEFAULT_TITLES: Record<CalloutType, string> = {
  formula: 'Formula',
  'exam-tip': 'Exam tip',
  warning: 'Watch out',
  definition: 'Definition',
};

const CALLOUT_NAMES = new Set<string>(['formula', 'exam-tip', 'warning', 'definition']);

interface DirectiveNode {
  type: 'containerDirective' | 'leafDirective' | 'textDirective';
  name: string;
  attributes?: Record<string, string | null | undefined>;
  children: RootContent[];
  data?: {
    hName?: string;
    hProperties?: Record<string, unknown>;
  };
}

function isContainerDirective(node: unknown): node is DirectiveNode {
  return (
    Boolean(node) &&
    typeof node === 'object' &&
    (node as { type?: string }).type === 'containerDirective'
  );
}

function makeElement(
  hName: string,
  hProperties: Record<string, unknown>,
  children: RootContent[],
): RootContent {
  return {
    type: 'paragraph',
    data: {
      hName,
      hProperties,
    },
    children: children as never,
  } as unknown as RootContent;
}

/**
 * Remark plugin transforming `remark-directive` container nodes into semantic
 * HTML elements via mdast `data.hName` / `data.hProperties` (zero raw HTML).
 */
export function remarkDirectivesToComponents() {
  return (tree: Root) => {
    visit(tree, 'containerDirective', (node: unknown) => {
      if (!isContainerDirective(node)) return;
      const name = node.name;

      if (CALLOUT_NAMES.has(name)) {
        const calloutType = name as CalloutType;
        const rawTitle = node.attributes?.title;
        const title =
          typeof rawTitle === 'string' && rawTitle.trim().length > 0
            ? rawTitle.trim()
            : CALLOUT_DEFAULT_TITLES[calloutType];
        node.data = {
          hName: 'aside',
          hProperties: {
            className: ['callout', `callout-${calloutType}`],
            'data-callout': calloutType,
            'data-title': title,
          },
        };
        return;
      }

      if (name === 'exercise') {
        const rawTitle = node.attributes?.title;
        const title =
          typeof rawTitle === 'string' && rawTitle.trim().length > 0
            ? rawTitle.trim()
            : 'Practice question';

        const answerNodes: DirectiveNode[] = [];
        const questionChildren: RootContent[] = [];

        for (const child of node.children) {
          if (isContainerDirective(child) && child.name === 'answer') {
            answerNodes.push(child);
          } else {
            questionChildren.push(child);
          }
        }

        const titleNode: RootContent = {
          type: 'heading',
          depth: 4,
          data: {
            hName: 'h4',
            hProperties: { className: ['exercise-title'] },
          },
          children: [{ type: 'text', value: title }],
        };

        const detailsChildren: RootContent[] = [];
        if (answerNodes.length === 1) {
          const answerNode = answerNodes[0]!;
          const summaryNode = makeElement('summary', {}, [{ type: 'text', value: 'Show answer' }]);
          const bodyNode = makeElement(
            'div',
            { className: ['exercise-answer-body'] },
            answerNode.children,
          );
          const detailsNode = makeElement(
            'details',
            { className: ['exercise-answer'] },
            [summaryNode, bodyNode],
          );
          detailsChildren.push(detailsNode);
        } else {
          console.warn(
            `Malformed :::exercise directive "${title}": expected 1 :::answer block, found ${answerNodes.length}.`,
          );
          for (const extra of answerNodes) {
            detailsChildren.push(
              makeElement('div', { className: ['exercise-answer-body'] }, extra.children),
            );
          }
        }

        node.data = {
          hName: 'section',
          hProperties: {
            className: ['exercise'],
            'aria-label': title,
          },
        };
        node.children = [titleNode, ...questionChildren, ...detailsChildren];
        return;
      }

      if (name === 'answer') {
        // Handled by parent `exercise`; leave visible if standalone/malformed.
        return;
      }
    });
  };
}
