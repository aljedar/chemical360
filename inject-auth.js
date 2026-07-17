const { Project, SyntaxKind } = require('ts-morph');

const project = new Project();
project.addSourceFilesAtPaths('src/app/actions/*.ts');

const files = project.getSourceFiles();
let updatedCount = 0;

for (const sourceFile of files) {
    let modified = false;

    // Ensure imports exist
    const hasGetServerSession = sourceFile.getImportDeclaration(decl => decl.getModuleSpecifierValue() === 'next-auth');
    if (!hasGetServerSession) {
        sourceFile.addImportDeclaration({
            namedImports: ['getServerSession'],
            moduleSpecifier: 'next-auth'
        });
        modified = true;
    }

    const hasAuthOptions = sourceFile.getImportDeclaration(decl => decl.getModuleSpecifierValue() === '@/lib/auth');
    if (!hasAuthOptions) {
        sourceFile.addImportDeclaration({
            namedImports: ['authOptions'],
            moduleSpecifier: '@/lib/auth'
        });
        modified = true;
    }

    const authBlock = `const session = await getServerSession(authOptions);\nif (!session) throw new Error("Unauthorized");`;

    // Process exported async functions
    const functions = sourceFile.getFunctions();
    for (const fn of functions) {
        if (fn.isExported() && fn.isAsync()) {
            const body = fn.getBodyText();
            if (body && !body.includes('getServerSession')) {
                fn.insertStatements(0, authBlock);
                modified = true;
            }
        }
    }

    // Also process exported arrow functions
    const varDecls = sourceFile.getVariableDeclarations();
    for (const vd of varDecls) {
        const initializer = vd.getInitializer();
        if (initializer && (initializer.getKind() === SyntaxKind.ArrowFunction || initializer.getKind() === SyntaxKind.FunctionExpression)) {
            const isExported = vd.getFirstAncestorByKind(SyntaxKind.VariableStatement)?.isExported();
            const isAsync = initializer.isAsync();
            if (isExported && isAsync) {
                const bodyText = initializer.getBodyText();
                if (bodyText && !bodyText.includes('getServerSession')) {
                    initializer.insertStatements(0, authBlock);
                    modified = true;
                }
            }
        }
    }

    if (modified) {
        sourceFile.saveSync();
        updatedCount++;
        console.log(`Updated ${sourceFile.getBaseName()}`);
    }
}

console.log(`Finished updating ${updatedCount} files.`);
