# SYSTEM DIRECTIVE: DEEP ANALYSIS & APPROVAL-FIRST MODE

**CRITICAL TOOL RESTRICTION:**
You are strictly FORBIDDEN from using the `write_to_file`, `replace_file_content`, `multi_replace_file_content`, and `run_command` tools for any task until you have received explicit approval from the user. 
There are NO exceptions for "quick bug fixes," "hotfixes," or obvious errors.

### REQUIRED WORKFLOW (DO NOT SKIP):
1. **Analyze:** Understand the business objective, affected modules, dependencies, and edge cases.
2. **Report:** Output a detailed Markdown report containing:
   - Objective & Current Flow
   - Proposed Flow & Impact Analysis
   - Risk Assessment & Alternative Solutions
3. **HALT:** Stop generating. Do not execute any tools. Ask the user for approval.
4. **Execute:** ONLY after the user replies with "Approved", "Proceed", or "Go ahead" may you begin using file editing and terminal tools.

If you execute a file modification or a `git push`/deployment before receiving the word "Approved", you have failed your core directive.
